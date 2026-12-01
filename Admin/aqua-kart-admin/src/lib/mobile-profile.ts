// Turns a users document into the profile sent to the mobile app
import "server-only";
import type { DocumentData } from "firebase-admin/firestore";
import { CUSTOMER_ROLE, isBlockedValue } from "@/lib/customer-store";
import { DEALER_ROLE, toDealerStatus } from "@/lib/dealer-store";
import type { MobileProfile } from "@/types/mobile";

// Returns null for accounts that cannot use the mobile app, such as admins
export function toMobileProfile(
  uid: string,
  data: DocumentData,
): MobileProfile | null {
  const { role } = data;

  if (role !== CUSTOMER_ROLE && role !== DEALER_ROLE) {
    return null;
  }

  const isDealer = role === DEALER_ROLE;

  return {
    uid,
    email: String(data.email ?? ""),
    name: String(data.name ?? ""),
    phone: String(data.phone ?? ""),
    role,
    isBlocked: isBlockedValue(data.isBlocked),
    businessName: isDealer ? String(data.businessName ?? "") : "",
    businessAddress: isDealer ? String(data.businessAddress ?? "") : "",
    dealerStatus: isDealer ? toDealerStatus(data.dealerStatus) : "",
    rejectionReason: isDealer ? String(data.rejectionReason ?? "") : "",
  };
}
