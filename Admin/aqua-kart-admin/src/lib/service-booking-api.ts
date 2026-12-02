// Service booking routes for the mobile app (customers and approved dealers).
// The admin side lives in /api/services. Customers can only see and cancel their own
// bookings, and never see the admin's internal notes.
import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { requireCartOwner } from "@/lib/cart-auth";
import { PRODUCT_COLLECTION } from "@/lib/category-store";
import { USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { isValidId } from "@/lib/product-store";
import {
  canCustomerCancelBooking,
  readNewBooking,
} from "@/lib/service-booking-input";
import { SERVICE_TYPES } from "@/lib/service-rules";
import {
  SERVICE_COLLECTION,
  SERVICE_HISTORY_COLLECTION,
  toBooking,
} from "@/lib/service-store";

// Stops a user from flooding the admin with requests
const MAX_OPEN_BOOKINGS = 5;
const OPEN_STATUSES = ["pending", "confirmed", "assigned", "in_progress"];
const MAX_LIST = 50;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// What the customer sees: no admin notes, no user details
function toCustomerView(id: string, data: FirebaseFirestore.DocumentData) {
  const booking = toBooking(id, data, undefined, undefined);

  return {
    id: booking.id,
    serviceType: booking.serviceType,
    productName: booking.productName,
    description: booking.description,
    address: booking.address,
    preferredDate: booking.preferredDate,
    status: booking.status,
    assignedTechnician: booking.assignedTechnician,
    canCancel: canCustomerCancelBooking(booking.status),
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
}

export async function handleCreateBooking(request: Request) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) return errorResponse(owner.error, owner.status);

  const today = new Date().toISOString().slice(0, 10);
  const input = readNewBooking(
    await request.json().catch(() => null),
    today,
    SERVICE_TYPES,
  );

  if ("error" in input) return errorResponse(input.error, 400);

  const { booking } = input;

  try {
    // A picked product must exist and be active. Its name is saved on the booking.
    let productName = booking.productName;

    if (booking.productId !== "") {
      if (!isValidId(booking.productId)) {
        return errorResponse("This product is not available.", 400);
      }

      const product = (
        await adminDb
          .collection(PRODUCT_COLLECTION)
          .doc(booking.productId)
          .get()
      ).data();

      if (!product || product.isActive !== true) {
        return errorResponse("This product is not available.", 400);
      }
      productName = String(product.name ?? "");
    }

    const mine = adminDb
      .collection(SERVICE_COLLECTION)
      .where("userId", "==", owner.uid);
    const open = (await mine.get()).docs.filter((document) =>
      OPEN_STATUSES.includes(String(document.data().status)),
    );

    if (open.length >= MAX_OPEN_BOOKINGS) {
      return errorResponse(
        "You already have several open service requests. Please wait for them to finish.",
        409,
      );
    }

    // A snapshot of the contact details, in case the profile changes later
    const user =
      (await adminDb.collection(USER_COLLECTION).doc(owner.uid).get()).data() ??
      {};
    const now = Timestamp.now();
    const bookingRef = adminDb.collection(SERVICE_COLLECTION).doc();
    const batch = adminDb.batch();

    // Status, user and dates are set here, never taken from the request
    batch.create(bookingRef, {
      userId: owner.uid,
      userRole: owner.role,
      customerName: String(user.name ?? ""),
      customerEmail: String(user.email ?? ""),
      customerPhone: String(user.phone ?? ""),
      serviceType: booking.serviceType,
      productId: booking.productId,
      productName,
      description: booking.description,
      address: booking.address,
      preferredDate: Timestamp.fromDate(
        new Date(`${booking.preferredDate}T00:00:00Z`),
      ),
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });
    batch.create(bookingRef.collection(SERVICE_HISTORY_COLLECTION).doc(), {
      from: "",
      to: "pending",
      changedBy: owner.uid,
      changedAt: now,
    });
    await batch.commit();

    return NextResponse.json({ id: bookingRef.id }, { status: 201 });
  } catch (error) {
    console.error("Could not create the service booking:", error);
    return errorResponse("Failed to book the service.", 500);
  }
}

export async function handleListBookings(request: Request) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) return errorResponse(owner.error, owner.status);

  try {
    const snapshot = await adminDb
      .collection(SERVICE_COLLECTION)
      .where("userId", "==", owner.uid)
      .get();

    // Sorted here so no composite index is needed
    const bookings = snapshot.docs
      .map((document) => toCustomerView(document.id, document.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, MAX_LIST);

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("Could not fetch service bookings:", error);
    return errorResponse("Failed to load your service bookings.", 500);
  }
}

export async function handleCancelBooking(request: Request, id: string) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) return errorResponse(owner.error, owner.status);
  if (!isValidId(id)) return errorResponse("Booking not found.", 404);

  const bookingRef = adminDb.collection(SERVICE_COLLECTION).doc(id);

  try {
    const result = await adminDb.runTransaction(async (transaction) => {
      const data = (await transaction.get(bookingRef)).data();

      // The same answer for "missing" and "not yours", so IDs cannot be probed
      if (!data || data.userId !== owner.uid) {
        return { error: "Booking not found.", status: 404 };
      }
      if (!canCustomerCancelBooking(String(data.status))) {
        return {
          error: "This booking can no longer be cancelled. Please contact us.",
          status: 409,
        };
      }

      const now = Timestamp.now();

      transaction.update(bookingRef, { status: "cancelled", updatedAt: now });
      transaction.create(
        bookingRef.collection(SERVICE_HISTORY_COLLECTION).doc(),
        {
          from: String(data.status),
          to: "cancelled",
          changedBy: owner.uid,
          changedAt: now,
        },
      );

      return { ok: true };
    });

    if ("error" in result) {
      return errorResponse(result.error as string, result.status as number);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not cancel the service booking:", error);
    return errorResponse("Failed to cancel the booking.", 500);
  }
}

