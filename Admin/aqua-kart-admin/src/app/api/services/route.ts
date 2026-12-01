// Admin only: these responses include internal admin notes
import { NextResponse } from "next/server";
import { PRODUCT_COLLECTION } from "@/lib/category-store";
import { USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { BOOKING_STATUSES, SERVICE_TYPES } from "@/lib/service-rules";
import {
  getDocumentsById,
  SERVICE_COLLECTION,
  toBooking,
} from "@/lib/service-store";
import { getAdminSession } from "@/lib/session";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Accepts only real dates written as YYYY-MM-DD
function isDate(text: string) {
  const date = new Date(`${text}T00:00:00Z`);

  return (
    /^\d{4}-\d{2}-\d{2}$/.test(text) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(text)
  );
}

// Get service bookings. Optional filters:
//   status, serviceType, search (booking ID, customer name, phone or product),
//   dateFrom and dateTo (preferred date, YYYY-MM-DD, both included, in UTC)
export async function GET(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  const query = new URL(request.url).searchParams;
  const status = query.get("status");
  const serviceType = query.get("serviceType");
  const dateFrom = query.get("dateFrom");
  const dateTo = query.get("dateTo");
  const search = (query.get("search") ?? "").trim().toLowerCase();

  if (status !== null && !BOOKING_STATUSES.some((s) => s === status)) {
    return errorResponse("Invalid status.", 400);
  }
  if (serviceType !== null && !SERVICE_TYPES.some((t) => t === serviceType)) {
    return errorResponse("Invalid serviceType.", 400);
  }
  if (
    (dateFrom !== null && !isDate(dateFrom)) ||
    (dateTo !== null && !isDate(dateTo))
  ) {
    return errorResponse("Dates must be written as YYYY-MM-DD.", 400);
  }
  if (dateFrom !== null && dateTo !== null && dateFrom > dateTo) {
    return errorResponse("dateFrom cannot be after dateTo.", 400);
  }

  try {
    const snapshot = await adminDb.collection(SERVICE_COLLECTION).get();

    const [customers, products] = await Promise.all([
      getDocumentsById(
        USER_COLLECTION,
        snapshot.docs.map((document) => document.data().userId),
      ),
      getDocumentsById(
        PRODUCT_COLLECTION,
        snapshot.docs.map((document) => document.data().productId),
      ),
    ]);

    // Spaces are ignored, so "9876543210" matches "98765 43210"
    const searchDigits = search.replaceAll(" ", "");

    const bookings = snapshot.docs
      .map((document) => {
        const data = document.data();

        return toBooking(
          document.id,
          data,
          customers.get(data.userId),
          products.get(data.productId),
        );
      })
      // Filtering here handles missing fields and needs no extra indexes
      .filter((booking) => {
        const day = booking.preferredDate.slice(0, 10);
        const matchesSearch =
          [booking.id, booking.customer.name, booking.productName].some(
            (text) => text.toLowerCase().includes(search),
          ) ||
          booking.customer.phone.replaceAll(" ", "").includes(searchDigits);

        return (
          matchesSearch &&
          (status === null || booking.status === status) &&
          (serviceType === null || booking.serviceType === serviceType) &&
          (dateFrom === null || day >= dateFrom) &&
          (dateTo === null || (day !== "" && day <= dateTo))
        );
      })
      // Newest bookings first
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return NextResponse.json(bookings);
  } catch (error) {
    console.error("Could not fetch service bookings:", error);
    return errorResponse("Failed to fetch service bookings.", 500);
  }
}
