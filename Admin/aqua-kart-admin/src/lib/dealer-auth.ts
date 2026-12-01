// Authorization for dealer (mobile app) API routes, such as reading wholesale
// prices or placing a bulk order. Admin routes use getAdminSession() instead.
import "server-only";
import { isBlockedValue, USER_COLLECTION } from "@/lib/customer-store";
import { DEALER_ROLE } from "@/lib/dealer-store";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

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
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  if (!token) {
    return { error: "Please sign in.", status: 401 };
  }

  let uid: string;

  try {
    // "true" also rejects disabled users and revoked sessions
    uid = (await adminAuth.verifyIdToken(token, true)).uid;
  } catch {
    return { error: "Please sign in again.", status: 401 };
  }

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
