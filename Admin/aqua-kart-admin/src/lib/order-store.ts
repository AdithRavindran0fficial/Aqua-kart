// Server-side helpers for order data
import "server-only";
import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import { USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/order-rules";
import { isValidId } from "@/lib/product-store";
import type { Order, OrderItem, StatusChange } from "@/types/order";

export const ORDER_COLLECTION = "orders";
export const ORDER_ITEM_COLLECTION = "items";
export const ORDER_HISTORY_COLLECTION = "statusHistory";

export function toIsoString(value: unknown) {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  return typeof value === "string" ? value : "";
}

function toText(value: unknown) {
  return typeof value === "string" ? value : "";
}

// Reads the user profiles of several buyers at once
export async function getBuyerProfiles(userIds: string[]) {
  const ids = [...new Set(userIds)].filter(isValidId);
  const profiles = new Map<string, DocumentData>();

  if (ids.length === 0) {
    return profiles;
  }

  const documents = await adminDb.getAll(
    ...ids.map((id) => adminDb.collection(USER_COLLECTION).doc(id)),
  );

  for (const document of documents) {
    const data = document.data();

    if (data) {
      profiles.set(document.id, data);
    }
  }

  return profiles;
}

// "profile" is the buyer's user document, if it still exists. If it does not,
// details saved on the order itself are used.
export function toOrder(
  id: string,
  data: DocumentData,
  profile: DocumentData | undefined,
): Order {
  const address = data.shippingAddress;
  const isMap = typeof address === "object" && address !== null;

  return {
    id,
    orderNumber: toText(data.orderNumber),
    userId: toText(data.userId),
    // The role comes from the order, not from the profile
    buyerRole:
      data.buyerRole === "customer" || data.buyerRole === "dealer"
        ? data.buyerRole
        : "unknown",
    buyer: {
      name: toText(profile?.name) || toText(data.buyerName),
      email: toText(profile?.email) || toText(data.buyerEmail),
      phone: toText(profile?.phone) || toText(data.buyerPhone),
      profileFound: profile !== undefined,
    },
    shippingAddress: {
      // An address saved as plain text is still shown
      address: isMap ? toText(address.address) : toText(address),
      city: isMap ? toText(address.city) : "",
      state: isMap ? toText(address.state) : "",
      postalCode: isMap ? String(address.postalCode ?? "") : "",
    },
    orderStatus:
      ORDER_STATUSES.find((status) => status === data.orderStatus) ??
      "unknown",
    paymentStatus:
      PAYMENT_STATUSES.find((status) => status === data.paymentStatus) ??
      "unknown",
    paymentMethod: toText(data.paymentMethod),
    paymentReference: toText(data.paymentReference),
    totalAmount:
      typeof data.totalAmount === "number" ? data.totalAmount : null,
    cancellation:
      data.orderStatus === "cancelled"
        ? {
            cancelledAt: toIsoString(data.cancelledAt),
            cancelledBy:
              data.cancelledByRole === "customer" ||
              data.cancelledByRole === "dealer" ||
              data.cancelledByRole === "admin"
                ? data.cancelledByRole
                : "unknown",
            reason: toText(data.cancelReason),
          }
        : null,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export function toOrderItem(id: string, data: DocumentData): OrderItem {
  const quantity = Number(data.quantity ?? 0);
  const unitPrice = Number(data.unitPrice ?? 0);

  return {
    id,
    productId: toText(data.productId),
    productName: toText(data.productName),
    productImage: toText(data.productImage),
    quantity,
    unitPrice,
    // The saved line total is kept. It is calculated only if it is missing.
    lineTotal:
      typeof data.lineTotal === "number"
        ? data.lineTotal
        : quantity * unitPrice,
  };
}

export function toStatusChange(id: string, data: DocumentData): StatusChange {
  return {
    id,
    field: data.field === "paymentStatus" ? "paymentStatus" : "orderStatus",
    from: toText(data.from),
    to: toText(data.to),
    changedBy: toText(data.changedBy),
    changedAt: toIsoString(data.changedAt),
  };
}
