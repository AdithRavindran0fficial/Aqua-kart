// Notification rules, used by both the admin screen and the API
import type { DeliveryStatus, TargetType } from "@/types/notification";

export const TITLE_LIMIT = 100;
export const BODY_LIMIT = 500;

export const DELIVERY_STATUSES: DeliveryStatus[] = [
  "pending",
  "sent",
  "failed",
];

export const TARGET_TYPES: TargetType[] = [
  "customer",
  "dealer",
  "all_customers",
  "all_approved_dealers",
];

export const targetTypeLabels = {
  customer: "One customer",
  dealer: "One approved dealer",
  all_customers: "All customers",
  all_approved_dealers: "All approved dealers",
};

export const deliveryStatusLabels = {
  pending: "Pending",
  sent: "Sent",
  failed: "Failed",
};

// True if the message goes to one chosen person
export function isSingleRecipient(targetType: TargetType) {
  return targetType === "customer" || targetType === "dealer";
}
