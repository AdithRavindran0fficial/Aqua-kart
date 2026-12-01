// Authorization for mobile routes that customers and dealers share, such as the
// product list. For one role only, use requireActiveCustomer() or
// requireApprovedDealer().
import "server-only";
import {
  CUSTOMER_ROLE,
  isBlockedValue,
  USER_COLLECTION,
} from "@/lib/customer-store";
import { DEALER_ROLE } from "@/lib/dealer-store";
import { adminDb } from "@/lib/firebase-admin";
import { verifyMobileToken } from "@/lib/mobile-auth";
import type { MobileRole } from "@/types/mobile";

type ShopperCheck =
  | { uid: string; role: MobileRole }
  | { error: string; status: 401 | 403 };

// Allows active customers and approved dealers
export async function requireShopper(request: Request): Promise<ShopperCheck> {
  const check = await verifyMobileToken(request);

  if ("error" in check) {
    return check;
  }

  const { uid } = check.user;

  // The role is read from the database, never taken from the request
  const user = (await adminDb.collection(USER_COLLECTION).doc(uid).get()).data();
  const role = user?.role;

  if (!user || (role !== CUSTOMER_ROLE && role !== DEALER_ROLE)) {
    return { error: "A customer or dealer account is required.", status: 403 };
  }
  if (isBlockedValue(user.isBlocked)) {
    return { error: "Your account has been blocked.", status: 403 };
  }
  if (role === DEALER_ROLE && user.dealerStatus !== "approved") {
    return { error: "Your dealer account is not approved.", status: 403 };
  }

  return { uid, role: role as MobileRole };
}
