// Shared logic for the customer and dealer order routes. Each route passes in
// the role it serves, and the caller's role is checked against it.
import "server-only";
import { NextResponse } from "next/server";
import { requireCartOwner, type CartRole } from "@/lib/cart-auth";
import { adminDb } from "@/lib/firebase-admin";
import { cancelOrder } from "@/lib/order-cancel";
import { createOrder } from "@/lib/order-create";
import {
  canBuyerCancel,
  readCancelBody,
  readCreateOrderBody,
  readIdempotencyKey,
  readPaging,
} from "@/lib/order-input";
import { notifyOrderEvent } from "@/lib/order-notifications";
import { ORDER_STATUSES } from "@/lib/order-rules";
import {
  ORDER_COLLECTION,
  ORDER_HISTORY_COLLECTION,
  ORDER_ITEM_COLLECTION,
  toOrder,
  toOrderItem,
  toStatusChange,
} from "@/lib/order-store";
import { isValidId } from "@/lib/product-store";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Checks the token, then that the account has the role this route serves
async function requireBuyer(request: Request, role: CartRole) {
  const check = await requireCartOwner(request);

  if ("error" in check) {
    return { response: errorResponse(check.error, check.status) };
  }
  if (check.role !== role) {
    return {
      response: errorResponse(`A ${role} account is required.`, 403),
    };
  }

  return { uid: check.uid };
}

function isDate(text: string) {
  const date = new Date(`${text}T00:00:00Z`);

  return (
    /^\d{4}-\d{2}-\d{2}$/.test(text) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(text)
  );
}

// The buyer sees the order without internal or buyer-profile fields
function toBuyerOrder(id: string, data: FirebaseFirestore.DocumentData) {
  const order = toOrder(id, data, undefined);

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    buyerRole: order.buyerRole,
    shippingAddress: order.shippingAddress,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    subtotal: typeof data.subtotal === "number" ? data.subtotal : null,
    totalAmount: order.totalAmount,
    cancellation: order.cancellation,
    canCancel: canBuyerCancel(order.orderStatus, order.paymentStatus),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export async function handleCreate(request: Request, role: CartRole) {
  const buyer = await requireBuyer(request, role);

  if ("response" in buyer) return buyer.response;

  const key = readIdempotencyKey(request.headers.get("idempotency-key"));

  if (!key) {
    return errorResponse(
      "Send an Idempotency-Key header of 8 to 64 letters, numbers or dashes.",
      400,
    );
  }

  const read = readCreateOrderBody(
    await request.json().catch(() => null),
    role === "dealer",
  );

  if ("error" in read) return errorResponse(read.error, 400);

  try {
    const result = await createOrder(buyer.uid, role, read.input, key);

    if (!result.ok) return errorResponse(result.error, result.status);

    if (result.created) {
      await notifyOrderEvent(
        "placed",
        {
          orderId: result.orderId,
          orderNumber: result.orderNumber,
          userId: buyer.uid,
          buyerRole: role,
        },
        result.orderId,
      );
    }

    return NextResponse.json(
      {
        orderId: result.orderId,
        orderNumber: result.orderNumber,
        orderStatus: "pending",
        paymentStatus: "pending",
      },
      // 200 when this was a repeat of an earlier request
      { status: result.created ? 201 : 200 },
    );
  } catch (error) {
    console.error("Could not place the order:", error);
    return errorResponse("Failed to place the order.", 500);
  }
}

export async function handleList(request: Request, role: CartRole) {
  const buyer = await requireBuyer(request, role);

  if ("response" in buyer) return buyer.response;

  const query = new URL(request.url).searchParams;
  const orderStatus = query.get("orderStatus");
  const dateFrom = query.get("dateFrom");
  const dateTo = query.get("dateTo");
  const paging = readPaging(query);

  if ("error" in paging) return errorResponse(paging.error, 400);
  if (orderStatus !== null && !ORDER_STATUSES.some((s) => s === orderStatus)) {
    return errorResponse("Invalid orderStatus.", 400);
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
    // One user's orders only. Sorting and filtering here needs no extra index.
    const snapshot = await adminDb
      .collection(ORDER_COLLECTION)
      .where("userId", "==", buyer.uid)
      .get();

    const orders = snapshot.docs
      .map((document) => toBuyerOrder(document.id, document.data()))
      .filter((order) => {
        const day = order.createdAt.slice(0, 10);

        return (
          (orderStatus === null || order.orderStatus === orderStatus) &&
          (dateFrom === null || day >= dateFrom) &&
          (dateTo === null || (day !== "" && day <= dateTo))
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const start = (paging.page - 1) * paging.limit;

    return NextResponse.json({
      orders: orders.slice(start, start + paging.limit),
      page: paging.page,
      limit: paging.limit,
      total: orders.length,
      hasMore: start + paging.limit < orders.length,
    });
  } catch (error) {
    console.error("Could not fetch orders:", error);
    return errorResponse("Failed to fetch orders.", 500);
  }
}

export async function handleGet(
  request: Request,
  role: CartRole,
  id: string,
) {
  const buyer = await requireBuyer(request, role);

  if ("response" in buyer) return buyer.response;
  if (!isValidId(id)) return errorResponse("Order not found.", 404);

  try {
    const orderRef = adminDb.collection(ORDER_COLLECTION).doc(id);
    const [orderSnapshot, itemSnapshot, historySnapshot] = await Promise.all([
      orderRef.get(),
      orderRef.collection(ORDER_ITEM_COLLECTION).get(),
      orderRef.collection(ORDER_HISTORY_COLLECTION).get(),
    ]);
    const data = orderSnapshot.data();

    // The same answer for a missing order and someone else's order
    if (!data || data.userId !== buyer.uid) {
      return errorResponse("Order not found.", 404);
    }

    const items = itemSnapshot.docs
      .map((document) => toOrderItem(document.id, document.data()))
      .sort((a, b) => a.productName.localeCompare(b.productName));

    // Only status changes of the order itself are shown, without admin IDs
    const history = historySnapshot.docs
      .map((document) => toStatusChange(document.id, document.data()))
      .sort((a, b) => a.changedAt.localeCompare(b.changedAt))
      .map(({ field, from, to, changedAt }) => ({ field, from, to, changedAt }));

    return NextResponse.json({ ...toBuyerOrder(id, data), items, history });
  } catch (error) {
    console.error("Could not fetch the order:", error);
    return errorResponse("Failed to fetch the order.", 500);
  }
}

export async function handleCancel(
  request: Request,
  role: CartRole,
  id: string,
) {
  const buyer = await requireBuyer(request, role);

  if ("response" in buyer) return buyer.response;
  if (!isValidId(id)) return errorResponse("Order not found.", 404);

  const read = readCancelBody(await request.json().catch(() => null));

  if ("error" in read) return errorResponse(read.error, 400);

  try {
    const result = await cancelOrder(id, { role, uid: buyer.uid }, read.reason);

    if (!result.ok) return errorResponse(result.error, result.status);

    await notifyOrderEvent(
      "cancelled",
      {
        orderId: result.orderId,
        orderNumber: result.orderNumber,
        userId: result.userId,
        buyerRole: role,
      },
      result.orderId,
    );

    return NextResponse.json({ orderId: id, orderStatus: "cancelled" });
  } catch (error) {
    console.error("Could not cancel the order:", error);
    return errorResponse("Failed to cancel the order.", 500);
  }
}
