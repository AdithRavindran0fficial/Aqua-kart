// Cancels an order. The status change, the stock restore and the history entry
// are saved in one transaction, and stock is given back at most once.
import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { PRODUCT_COLLECTION } from "@/lib/category-store";
import { adminDb } from "@/lib/firebase-admin";
import { canBuyerCancel } from "@/lib/order-input";
import { getNextOrderStatuses } from "@/lib/order-rules";
import {
  ORDER_COLLECTION,
  ORDER_HISTORY_COLLECTION,
  ORDER_ITEM_COLLECTION,
  toOrder,
} from "@/lib/order-store";

export type Canceller =
  | { role: "customer" | "dealer"; uid: string }
  | { role: "admin"; uid: string };

export type CancelResult =
  | { ok: true; orderId: string; userId: string; orderNumber: string }
  | { ok: false; error: string; status: 403 | 404 | 409 };

export async function cancelOrder(
  orderId: string,
  by: Canceller,
  reason: string,
): Promise<CancelResult> {
  const orderRef = adminDb.collection(ORDER_COLLECTION).doc(orderId);

  return adminDb.runTransaction(async (transaction): Promise<CancelResult> => {
    const [orderSnapshot, itemSnapshot] = await Promise.all([
      transaction.get(orderRef),
      transaction.get(orderRef.collection(ORDER_ITEM_COLLECTION)),
    ]);
    const data = orderSnapshot.data();

    // Buyers get the same answer for missing orders and other people's orders
    if (!data || (by.role !== "admin" && data.userId !== by.uid)) {
      return { ok: false, error: "Order not found.", status: 404 };
    }

    const order = toOrder(orderId, data, undefined);

    if (!getNextOrderStatuses(order).includes("cancelled")) {
      return {
        ok: false,
        error: `An order that is ${order.orderStatus} cannot be cancelled.`,
        status: 409,
      };
    }
    if (
      by.role !== "admin" &&
      !canBuyerCancel(order.orderStatus, order.paymentStatus)
    ) {
      return {
        ok: false,
        error:
          "This order can no longer be cancelled here. Please contact support.",
        status: 403,
      };
    }

    // Product documents are read before anything is written
    const shouldRestore =
      data.stockDeducted === true && data.stockRestored !== true;
    const quantities = new Map<string, number>();

    if (shouldRestore) {
      itemSnapshot.docs.forEach((document) => {
        const { productId, quantity } = document.data();
        quantities.set(
          String(productId),
          (quantities.get(String(productId)) ?? 0) + Number(quantity),
        );
      });
    }

    const productSnapshots = shouldRestore
      ? await transaction.getAll(
          ...[...quantities.keys()].map((id) =>
            adminDb.collection(PRODUCT_COLLECTION).doc(id),
          ),
        )
      : [];

    const now = Timestamp.now();

    productSnapshots.forEach((product) => {
      // A product deleted since the order cannot get its stock back
      if (product.exists) {
        transaction.update(product.ref, {
          stockQuantity:
            Math.max(0, Math.floor(Number(product.data()?.stockQuantity)) || 0) +
            (quantities.get(product.id) ?? 0),
          updatedAt: now,
        });
      }
    });

    transaction.update(orderRef, {
      orderStatus: "cancelled",
      cancelledAt: now,
      cancelledBy: by.uid,
      cancelledByRole: by.role,
      cancelReason: reason,
      ...(shouldRestore ? { stockRestored: true } : {}),
      updatedAt: now,
    });
    transaction.create(orderRef.collection(ORDER_HISTORY_COLLECTION).doc(), {
      field: "orderStatus",
      from: order.orderStatus,
      to: "cancelled",
      changedBy: by.uid,
      changedAt: now,
    });

    return {
      ok: true,
      orderId,
      userId: String(data.userId),
      orderNumber: String(data.orderNumber ?? ""),
    };
  });
}
