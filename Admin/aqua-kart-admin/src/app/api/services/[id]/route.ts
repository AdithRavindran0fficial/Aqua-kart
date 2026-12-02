// Admin only: these responses include internal admin notes
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { PRODUCT_COLLECTION } from "@/lib/category-store";
import { USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { isValidId } from "@/lib/product-store";
import {
  ADMIN_NOTES_LIMIT,
  BOOKING_STATUSES,
  canChangeTechnician,
  getNextBookingStatuses,
  needsTechnician,
  TECHNICIAN_NAME_LIMIT,
  TECHNICIAN_PHONE_LIMIT,
} from "@/lib/service-rules";
import {
  getDocumentsById,
  SERVICE_COLLECTION,
  SERVICE_HISTORY_COLLECTION,
  toBooking,
  toBookingStatusChange,
} from "@/lib/service-store";
import { getAdminSession } from "@/lib/session";
import { notifyUser } from "@/lib/user-notifications";
import type { Technician } from "@/types/service";

const ALLOWED_FIELDS = ["status", "assignedTechnician", "adminNotes"];

// Push title and message for each new booking status ("pending" never sends one)
const STATUS_TEXT: { [status: string]: [string, string] } = {
  confirmed: ["Service confirmed", "Your service booking was confirmed."],
  assigned: [
    "Technician assigned",
    "A technician was assigned to your service booking.",
  ],
  in_progress: ["Service started", "Your service is in progress."],
  completed: ["Service completed", "Your service booking was completed."],
  cancelled: ["Service cancelled", "Your service booking was cancelled."],
};

// The [id] folder name becomes params.id
interface RouteContext {
  params: Promise<{ id: string }>;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Returns the cleaned technician, or null if it is not valid
function readTechnician(value: unknown): Technician | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  const map = value as { [key: string]: unknown };
  const { name, phone = "" } = map;

  if (Object.keys(map).some((key) => key !== "name" && key !== "phone")) {
    return null;
  }
  if (typeof name !== "string" || typeof phone !== "string") {
    return null;
  }

  const technician = { name: name.trim(), phone: phone.trim() };

  if (
    technician.name === "" ||
    technician.name.length > TECHNICIAN_NAME_LIMIT ||
    technician.phone.length > TECHNICIAN_PHONE_LIMIT
  ) {
    return null;
  }

  return technician;
}

// Adds the customer and product details to a booking document
async function toBookingWithDetails(
  id: string,
  data: FirebaseFirestore.DocumentData,
) {
  const [customers, products] = await Promise.all([
    getDocumentsById(USER_COLLECTION, [data.userId]),
    getDocumentsById(PRODUCT_COLLECTION, [data.productId]),
  ]);

  return toBooking(
    id,
    data,
    customers.get(data.userId),
    products.get(data.productId),
  );
}

// Get one booking with its customer, product and status history
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Booking not found.", 404);
    }

    const bookingRef = adminDb.collection(SERVICE_COLLECTION).doc(id);
    const [booking, historySnapshot] = await Promise.all([
      bookingRef.get(),
      bookingRef.collection(SERVICE_HISTORY_COLLECTION).get(),
    ]);
    const data = booking.data();

    if (!data) {
      return errorResponse("Booking not found.", 404);
    }

    const history = historySnapshot.docs
      .map((document) => toBookingStatusChange(document.id, document.data()))
      // Newest change first
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt));

    return NextResponse.json({
      ...(await toBookingWithDetails(id, data)),
      history,
    });
  } catch (error) {
    console.error("Could not fetch the booking:", error);
    return errorResponse("Failed to fetch the booking.", 500);
  }
}

// Change the status, technician and/or admin notes
export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return errorResponse("Invalid request body.", 400);
  }

  const keys = Object.keys(body);

  if (
    keys.length === 0 ||
    keys.some((key) => !ALLOWED_FIELDS.includes(key))
  ) {
    return errorResponse(
      "Send only status, assignedTechnician and/or adminNotes.",
      400,
    );
  }

  const newStatus = BOOKING_STATUSES.find((s) => s === body.status);

  if (keys.includes("status") && !newStatus) {
    return errorResponse(
      `status must be one of: ${BOOKING_STATUSES.join(", ")}.`,
      400,
    );
  }

  const changesTechnician = keys.includes("assignedTechnician");
  // null means "remove the technician"
  const newTechnician =
    body.assignedTechnician === null
      ? null
      : readTechnician(body.assignedTechnician);

  if (
    changesTechnician &&
    body.assignedTechnician !== null &&
    !newTechnician
  ) {
    return errorResponse(
      `The technician needs a name (up to ${TECHNICIAN_NAME_LIMIT} characters) and an optional phone (up to ${TECHNICIAN_PHONE_LIMIT}).`,
      400,
    );
  }

  const changesNotes = keys.includes("adminNotes");

  if (
    changesNotes &&
    (typeof body.adminNotes !== "string" ||
      body.adminNotes.trim().length > ADMIN_NOTES_LIMIT)
  ) {
    return errorResponse(
      `adminNotes must be text of up to ${ADMIN_NOTES_LIMIT} characters.`,
      400,
    );
  }

  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Booking not found.", 404);
    }

    const bookingRef = adminDb.collection(SERVICE_COLLECTION).doc(id);

    // A transaction checks the current booking, saves the changes and records
    // the history in one step
    const result = await adminDb.runTransaction(async (transaction) => {
      const data = (await transaction.get(bookingRef)).data();

      if (!data) {
        return { error: "Booking not found.", status: 404 };
      }

      const current = toBooking(id, data, undefined, undefined);

      if (changesTechnician && !canChangeTechnician(current.status)) {
        return {
          error: `The technician cannot be changed on a ${current.status} booking.`,
          status: 409,
        };
      }
      if (
        newStatus &&
        !getNextBookingStatuses(current.status).includes(newStatus)
      ) {
        return {
          error: `The status cannot change from ${current.status} to ${newStatus}.`,
          status: 409,
        };
      }

      const technician = changesTechnician
        ? newTechnician
        : current.assignedTechnician;
      let finalStatus = newStatus ?? current.status;

      // Removing the technician from an assigned booking returns it to confirmed
      if (!newStatus && !technician && current.status === "assigned") {
        finalStatus = "confirmed";
      }

      if (
        (newStatus || changesTechnician) &&
        needsTechnician(finalStatus) &&
        !technician
      ) {
        return { error: "Assign a technician first.", status: 409 };
      }

      const now = Timestamp.now();
      const changes: { [field: string]: unknown } = { updatedAt: now };

      if (finalStatus !== current.status) {
        changes.status = finalStatus;
      }
      if (changesTechnician) {
        changes.assignedTechnician = newTechnician ?? FieldValue.delete();
      }
      if (changesNotes) {
        changes.adminNotes = body.adminNotes.trim() || FieldValue.delete();
      }

      transaction.update(bookingRef, changes);

      if (finalStatus !== current.status) {
        transaction.create(
          bookingRef.collection(SERVICE_HISTORY_COLLECTION).doc(),
          {
            from: current.status,
            to: finalStatus,
            // Taken from the verified session, never from the request
            changedBy: session.uid,
            changedAt: now,
          },
        );
      }

      // Removed fields become empty in toBooking()
      return { data: { ...data, ...changes }, previousStatus: current.status };
    });

    if ("error" in result) {
      return errorResponse(result.error as string, result.status as number);
    }

    const saved = result.data as FirebaseFirestore.DocumentData;

    // Tell the customer when the status changed (not for notes-only edits)
    const statusText = STATUS_TEXT[String(saved.status)];

    if (statusText && saved.status !== result.previousStatus) {
      await notifyUser(
        String(saved.userId ?? ""),
        statusText[0],
        statusText[1],
        `service-${saved.status}-${id}-${Date.now()}`,
      );
    }

    return NextResponse.json(await toBookingWithDetails(id, saved));
  } catch (error) {
    console.error("Could not update the booking:", error);
    return errorResponse("Failed to update the booking.", 500);
  }
}
