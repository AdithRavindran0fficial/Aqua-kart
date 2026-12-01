// Server-side helpers for customer data
import "server-only";
import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import type { Customer } from "@/types/customer";

export const USER_COLLECTION = "users";
export const CUSTOMER_ROLE = "customer";

// A missing field means not blocked. Any other unexpected value, such as the
// text "true", counts as blocked, so a typing mistake cannot unblock someone.
export function isBlockedValue(value: unknown) {
  return value !== undefined && value !== false;
}

// Only these fields are sent to the browser
export function toCustomer(id: string, data: DocumentData): Customer {
  const { createdAt } = data;

  return {
    id,
    name: String(data.name ?? ""),
    email: String(data.email ?? ""),
    phone: String(data.phone ?? ""),
    createdAt:
      createdAt instanceof Timestamp
        ? createdAt.toDate().toISOString()
        : typeof createdAt === "string"
          ? createdAt
          : "",
    isBlocked: isBlockedValue(data.isBlocked),
  };
}
