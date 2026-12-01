// Authorization for dealer (mobile app) API routes, such as reading wholesale
// prices or placing a bulk order. Admin routes use getAdminSession() instead.
import "server-only";
import { isBlockedValue, USER_COLLECTION } from "@/lib/customer-store";
import { DEALER_ROLE } from "@/lib/dealer-store";
import { adminDb } from "@/lib/firebase-admin";
import { verifyMobileToken } from "@/lib/mobile-auth";

type DealerCheck = { uid: string } | { error: string; status: 401 | 403 };

// The app must send the header "Authorization: Bearer <Firebase ID token>".
// Use it at the start of every dealer route, before reading dealerPrices:
//
//   const dealer = await requireApprovedDealer(request);
//   if ("error" in dealer) {
//     return NextResponse.json({ error: dealer.error }, { status: dealer.status });
//   }
export async function requireApprovedDealer(
  request: Request,
): Promise<DealerCheck> {
  const check = await verifyMobileToken(request);

  if ("error" in check) {
    return check;
  }

  const { uid } = check.user;

  // The UID comes from the verified token, never from the request.
  // Read on every request, so rejecting or blocking takes effect immediately.
  const user = (await adminDb.collection(USER_COLLECTION).doc(uid).get()).data();

  if (!user || user.role !== DEALER_ROLE) {
    return { error: "A dealer account is required.", status: 403 };
  }
  if (isBlockedValue(user.isBlocked)) {
    return { error: "Your account has been blocked.", status: 403 };
  }
  if (user.dealerStatus !== "approved") {
    return { error: "Your dealer account is not approved.", status: 403 };
  }

  return { uid };
}
