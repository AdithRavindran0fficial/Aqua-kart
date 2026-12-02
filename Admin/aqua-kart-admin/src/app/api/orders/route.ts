import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/order-rules";
import {
  getBuyerProfiles,
  ORDER_COLLECTION,
  toOrder,
} from "@/lib/order-store";
import { getAdminSession } from "@/lib/session";

const BUYER_ROLES = ["customer", "dealer"];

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

// Get orders, without their items (admin only). Optional filters:
//   orderStatus, paymentStatus, buyerRole, search (order number, ID, name or email),
//   dateFrom and dateTo (YYYY-MM-DD, both included, in UTC)
export async function GET(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  const query = new URL(request.url).searchParams;
  const orderStatus = query.get("orderStatus");
  const paymentStatus = query.get("paymentStatus");
  const buyerRole = query.get("buyerRole");
  const dateFrom = query.get("dateFrom");
  const dateTo = query.get("dateTo");
  const search = (query.get("search") ?? "").trim().toLowerCase();

  if (orderStatus !== null && !ORDER_STATUSES.some((s) => s === orderStatus)) {
    return errorResponse("Invalid orderStatus.", 400);
  }
  if (
    paymentStatus !== null &&
    !PAYMENT_STATUSES.some((s) => s === paymentStatus)
  ) {
    return errorResponse("Invalid paymentStatus.", 400);
  }
  if (buyerRole !== null && !BUYER_ROLES.includes(buyerRole)) {
    return errorResponse("buyerRole must be customer or dealer.", 400);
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
    const snapshot = await adminDb.collection(ORDER_COLLECTION).get();
    const profiles = await getBuyerProfiles(
      snapshot.docs.map((document) => String(document.data().userId ?? "")),
    );

    const orders = snapshot.docs
      .map((document) => {
        const data = document.data();
        return toOrder(document.id, data, profiles.get(data.userId));
      })
      // Filtering here handles missing fields and needs no extra indexes
      .filter((order) => {
        const day = order.createdAt.slice(0, 10);

        return (
          (orderStatus === null || order.orderStatus === orderStatus) &&
          (paymentStatus === null || order.paymentStatus === paymentStatus) &&
          (buyerRole === null || order.buyerRole === buyerRole) &&
          (dateFrom === null || day >= dateFrom) &&
          (dateTo === null || (day !== "" && day <= dateTo)) &&
          [order.id, order.orderNumber, order.buyer.name, order.buyer.email].some(
            (text) => text.toLowerCase().includes(search),
          )
        );
      })
      // Newest first
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return NextResponse.json(orders);
  } catch (error) {
    console.error("Could not fetch orders:", error);
    return errorResponse("Failed to fetch orders.", 500);
  }
}
