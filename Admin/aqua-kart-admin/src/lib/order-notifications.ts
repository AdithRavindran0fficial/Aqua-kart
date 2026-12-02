// Sends order and in-app notifications. A failure here never fails an order.
import "server-only";
import { isBlockedValue, USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { sendToRecipients } from "@/lib/notification-sender";

export type OrderEvent =
  | "placed"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

const BUYER_TEXT: { [event in OrderEvent]: (n: string) => [string, string] } = {
  placed: (n) => ["Order placed", `Your order ${n} was placed successfully.`],
  confirmed: (n) => ["Order confirmed", `Your order ${n} has been confirmed.`],
  processing: (n) => ["Order processing", `Your order ${n} is being prepared.`],
  shipped: (n) => ["Order shipped", `Your order ${n} is on its way.`],
  delivered: (n) => ["Order delivered", `Your order ${n} was delivered.`],
  cancelled: (n) => ["Order cancelled", `Your order ${n} was cancelled.`],
};

// Admins are the users with the admin claim and a role of "admin" in users/
async function findAdminIds() {
  const snapshot = await adminDb
    .collection(USER_COLLECTION)
    .where("role", "==", "admin")
    .get();

  return snapshot.docs
    .filter((document) => !isBlockedValue(document.data().isBlocked))
    .map((document) => document.id);
}

// "key" makes the send safe to repeat, so a retry cannot notify twice
export async function notifyOrderEvent(
  event: OrderEvent,
  order: {
    orderId: string;
    orderNumber: string;
    userId: string;
    buyerRole: string;
  },
  key: string,
) {
  const label = order.orderNumber || order.orderId;
  const [title, body] = BUYER_TEXT[event](label);
  const requestId = `order-${event}-${key}`.slice(0, 64);

  try {
    await sendToRecipients(
      [order.userId],
      { title, body, orderId: order.orderId },
      requestId,
    );

    // Admins are told about new and cancelled orders only
    if (event === "placed" || event === "cancelled") {
      const adminIds = await findAdminIds();

      if (adminIds.length > 0) {
        await sendToRecipients(
          adminIds,
          {
            title: event === "placed" ? "New order" : "Order cancelled",
            body: `${order.buyerRole === "dealer" ? "Dealer" : "Customer"} order ${label} was ${event === "placed" ? "placed" : "cancelled"}.`,
            orderId: order.orderId,
          },
          `${requestId}-admin`.slice(0, 64),
        );
      }
    }
  } catch (error) {
    console.error("Could not send an order notification:", error);
  }
}
