// Server-side helpers for dealer data. Dealers are stored in the users collection.
import "server-only";
import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import { isBlockedValue } from "@/lib/customer-store";
import type { Dealer, DealerStatus } from "@/types/dealer";

export const DEALER_ROLE = "dealer";
export const DEALER_STATUSES: DealerStatus[] = [
  "pending",
  "approved",
  "rejected",
];

function toIsoString(value: unknown) {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  return typeof value === "string" ? value : "";
}

// A missing or unknown status is treated as pending, which gives no access
export function toDealerStatus(value: unknown): DealerStatus {
  return DEALER_STATUSES.find((status) => status === value) ?? "pending";
}

// Only these fields are sent to the browser
export function toDealer(id: string, data: DocumentData): Dealer {
  return {
    id,
    name: String(data.name ?? ""),
    email: String(data.email ?? ""),
    phone: String(data.phone ?? ""),
    businessName: String(data.businessName ?? ""),
    businessAddress: String(data.businessAddress ?? ""),
    dealerStatus: toDealerStatus(data.dealerStatus),
    isBlocked: isBlockedValue(data.isBlocked),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
    approvedAt: toIsoString(data.approvedAt),
    rejectedAt: toIsoString(data.rejectedAt),
    rejectionReason:
      typeof data.rejectionReason === "string" ? data.rejectionReason : "",
  };
}
