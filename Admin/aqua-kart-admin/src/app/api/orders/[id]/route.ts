import { Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { cancelOrder } from "@/lib/order-cancel";
import { notifyOrderEvent } from "@/lib/order-notifications";
import {
  getNextOrderStatuses,
  getNextPaymentStatuses,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
} from "@/lib/order-rules";
import {
  getBuyerProfiles,
  ORDER_COLLECTION,
  ORDER_HISTORY_COLLECTION,
  ORDER_ITEM_COLLECTION,
  toOrder,
  toOrderItem,
  toStatusChange,
} from "@/lib/order-store";
import { isValidId } from "@/lib/product-store";
import { getAdminSession } from "@/lib/session";
import { notifyUser } from "@/lib/user-notifications";

// Push titles for payment changes ("pending" never sends a notification)
const PAYMENT_TITLES: { [status: string]: string } = {
  paid: "Payment received",
  failed: "Payment failed",
  refunded: "Payment refunded",
};

// The [id] folder name becomes params.id
interface RouteContext {
  params: Promise<{ id: string }>;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Get one order with its items, buyer and status history (admin only)
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Order not found.", 404);
    }

    const orderRef = adminDb.collection(ORDER_COLLECTION).doc(id);
    const [orderSnapshot, itemSnapshot, historySnapshot] = await Promise.all([
      orderRef.get(),
      orderRef.collection(ORDER_ITEM_COLLECTION).get(),
      orderRef.collection(ORDER_HISTORY_COLLECTION).get(),
    ]);
    const data = orderSnapshot.data();

    if (!data) {
      return errorResponse("Order not found.", 404);
    }

    const profiles = await getBuyerProfiles([String(data.userId ?? "")]);

    const items = itemSnapshot.docs
      .map((document) => toOrderItem(document.id, document.data()))
      .sort((a, b) => a.productName.localeCompare(b.productName));

    const history = historySnapshot.docs
      .map((document) => toStatusChange(document.id, document.data()))
      // Newest change first
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt));

    return NextResponse.json({
      ...toOrder(id, data, profiles.get(data.userId)),
      items,
      subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0),
      history,
    });
  } catch (error) {
    console.error("Could not fetch the order:", error);
    return errorResponse("Failed to fetch the order.", 500);
  }
}

// Change the order status and/or payment status (admin only).
// Items, prices, totals and stock are never changed here.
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
    keys.some((key) => key !== "orderStatus" && key !== "paymentStatus")
  ) {
    return errorResponse("Send only orderStatus and/or paymentStatus.", 400);
  }

  const orderStatus = ORDER_STATUSES.find((s) => s === body.orderStatus);
  const paymentStatus = PAYMENT_STATUSES.find((s) => s === body.paymentStatus);

  if (keys.includes("orderStatus") && !orderStatus) {
    return errorResponse(
      `orderStatus must be one of: ${ORDER_STATUSES.join(", ")}.`,
      400,
    );
  }
  if (keys.includes("paymentStatus") && !paymentStatus) {
    return errorResponse(
      `paymentStatus must be one of: ${PAYMENT_STATUSES.join(", ")}.`,
      400,
    );
  }

  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Order not found.", 404);
    }

    const orderRef = adminDb.collection(ORDER_COLLECTION).doc(id);

    // Cancelling also gives the stock back, so it has its own shared code
    if (orderStatus === "cancelled") {
      if (paymentStatus) {
        return errorResponse(
          "Cancel the order first, then change the payment status.",
          400,
        );
      }

      const cancelled = await cancelOrder(
        id,
        { role: "admin", uid: session.uid },
        "",
      );

      if (!cancelled.ok) {
        return errorResponse(cancelled.error, cancelled.status);
      }

      const after = (await orderRef.get()).data() ?? {};
      const profiles = await getBuyerProfiles([String(after.userId ?? "")]);

      await notifyOrderEvent(
        "cancelled",
        {
          orderId: id,
          orderNumber: cancelled.orderNumber,
          userId: cancelled.userId,
          buyerRole: String(after.buyerRole ?? ""),
        },
        id,
      );

      return NextResponse.json(
        toOrder(id, after, profiles.get(String(after.userId))),
      );
    }

    // A transaction checks the current statuses, saves the new ones and records
    // the history in one step
    const result = await adminDb.runTransaction(async (transaction) => {
      const data = (await transaction.get(orderRef)).data();

      if (!data) {
        return { error: "Order not found.", status: 404 };
      }

      const current = toOrder(id, data, undefined);

      if (orderStatus && !getNextOrderStatuses(current).includes(orderStatus)) {
        return {
          error: `The order status cannot change from ${current.orderStatus} to ${orderStatus}.`,
          status: 409,
        };
      }

      // Check the payment against the order status as it will be afterwards
      const afterOrderChange = {
        ...current,
        orderStatus: orderStatus ?? current.orderStatus,
      };

      if (
        paymentStatus &&
        !getNextPaymentStatuses(afterOrderChange).includes(paymentStatus)
      ) {
        return {
          error: `The payment status cannot change from ${current.paymentStatus} to ${paymentStatus}.`,
          status: 409,
        };
      }

      const now = Timestamp.now();
      const changes = {
        ...(orderStatus && { orderStatus }),
        ...(paymentStatus && { paymentStatus }),
        updatedAt: now,
      };

      transaction.update(orderRef, changes);

      // One history entry for each status that changed
      for (const field of ["orderStatus", "paymentStatus"] as const) {
        const newValue = field === "orderStatus" ? orderStatus : paymentStatus;

        if (newValue) {
          transaction.create(
            orderRef.collection(ORDER_HISTORY_COLLECTION).doc(),
            {
              field,
              from: current[field],
              to: newValue,
              changedBy: session.uid,
              changedAt: now,
            },
          );
        }
      }

      return { data: { ...data, ...changes } };
    });

    if ("error" in result) {
      return errorResponse(result.error as string, result.status as number);
    }

    const data = result.data as Record<string, unknown>;
    const profiles = await getBuyerProfiles([String(data.userId ?? "")]);

    // Tell the buyer about the change. These helpers never throw, so a push
    // problem cannot make a saved change look like it failed.
    const orderNumber = String(data.orderNumber ?? "") || id;

    // "cancelled" is handled above, and "pending" can never be a new status
    if (orderStatus && orderStatus !== "pending") {
      await notifyOrderEvent(
        orderStatus,
        {
          orderId: id,
          orderNumber,
          userId: String(data.userId ?? ""),
          buyerRole: String(data.buyerRole ?? ""),
        },
        id,
      );
    }
    if (paymentStatus && paymentStatus !== "pending") {
      await notifyUser(
        String(data.userId ?? ""),
        PAYMENT_TITLES[paymentStatus],
        `The payment for order ${orderNumber} is now ${paymentStatus}.`,
        // Time in the key: a payment can fail, then be paid, so one key is not enough
        `order-pay-${paymentStatus}-${id}-${Date.now()}`,
        id,
      );
    }

    return NextResponse.json(
      toOrder(id, data, profiles.get(String(data.userId))),
    );
  } catch (error) {
    console.error("Could not update the order:", error);
    return errorResponse("Failed to update the order.", 500);
  }
}
