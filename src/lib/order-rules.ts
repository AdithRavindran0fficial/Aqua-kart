// Order and payment status rules, used by both the admin screen and the API
import type { Order, OrderStatus, PaymentStatus } from "@/types/order";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  "pending",
  "paid",
  "failed",
  "refunded",
];

// Which order statuses can follow each one. Change these lists to change the rules.
const NEXT_ORDER_STATUSES: { [status: string]: OrderStatus[] } = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  // Delivered and cancelled orders are finished
  delivered: [],
  cancelled: [],
};

const NEXT_PAYMENT_STATUSES: { [status: string]: PaymentStatus[] } = {
  pending: ["paid", "failed"],
  failed: ["pending", "paid"],
  // Money that was received can only be refunded
  paid: ["refunded"],
  refunded: [],
};

export function getNextOrderStatuses(order: Order) {
  return NEXT_ORDER_STATUSES[order.orderStatus] ?? [];
}

export function getNextPaymentStatuses(order: Order) {
  const next = NEXT_PAYMENT_STATUSES[order.paymentStatus] ?? [];

  // A cancelled order cannot be marked as paid
  if (order.orderStatus === "cancelled") {
    return next.filter((status) => status !== "paid");
  }

  return next;
}

// Text shown on screen
export const orderStatusLabels = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  unknown: "Unknown",
};

export const paymentStatusLabels = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
  unknown: "Unknown",
};

export const buyerRoleLabels = {
  customer: "Customer",
  dealer: "Dealer",
  unknown: "Unknown",
};

// Turns a saved value such as "paid" into "Paid"
export function getStatusLabel(status: string) {
  const words = status.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
