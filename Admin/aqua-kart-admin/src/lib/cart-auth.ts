// Checks that the caller may use a cart: an active customer or an approved dealer
import "server-only";
import {
  CUSTOMER_ROLE,
  isBlockedValue,
  USER_COLLECTION,
} from "@/lib/customer-store";
import { DEALER_ROLE } from "@/lib/dealer-store";
import { adminDb } from "@/lib/firebase-admin";
import { verifyMobileToken } from "@/lib/mobile-auth";

export type CartRole = "customer" | "dealer";

type CartOwnerCheck =
  | { uid: string; role: CartRole }
  | { error: string; status: 401 | 403 };

// Use it at the start of every cart route. The UID comes from the verified token,
// and the role from the database. Neither is ever taken from the request.
export async function requireCartOwner(
  request: Request,
): Promise<CartOwnerCheck> {
  const check = await verifyMobileToken(request);

  if ("error" in check) {
    return check;
  }

  const { uid, admin } = check.user;

  if (admin === true) {
    return { error: "Admin accounts cannot use the cart.", status: 403 };
  }

  // Read on every request, so blocking or rejecting takes effect immediately
  const user = (await adminDb.collection(USER_COLLECTION).doc(uid).get()).data();

  if (!user || (user.role !== CUSTOMER_ROLE && user.role !== DEALER_ROLE)) {
    return { error: "A customer or dealer account is required.", status: 403 };
  }
  if (isBlockedValue(user.isBlocked)) {
    return { error: "Your account has been blocked.", status: 403 };
  }
  if (user.role === DEALER_ROLE && user.dealerStatus !== "approved") {
    return { error: "Your dealer account is not approved.", status: 403 };
  }

  return { uid, role: user.role };
}
