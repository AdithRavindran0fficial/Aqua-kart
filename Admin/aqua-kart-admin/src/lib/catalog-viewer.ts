// Decides whether the person browsing the catalog may see dealer (wholesale) prices
import "server-only";
import { isBlockedValue, USER_COLLECTION } from "@/lib/customer-store";
import { DEALER_ROLE } from "@/lib/dealer-store";
import { adminDb } from "@/lib/firebase-admin";
import { verifyMobileToken } from "@/lib/mobile-auth";

// The catalog is public, so a missing or invalid token is not an error.
// Visitors, customers, pending dealers and blocked users all see retail prices.
export async function canSeeDealerPrices(request: Request): Promise<boolean> {
  if (!request.headers.get("authorization")) {
    return false;
  }

  const check = await verifyMobileToken(request);

  if ("error" in check) {
    return false;
  }

  // The role is read from the database, never taken from the request
  const user = (
    await adminDb.collection(USER_COLLECTION).doc(check.user.uid).get()
  ).data();

  return (
    user?.role === DEALER_ROLE &&
    user.dealerStatus === "approved" &&
    !isBlockedValue(user.isBlocked)
  );
}
