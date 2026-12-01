// Authorization for customer (mobile app) API routes, such as placing an order.
// Admin routes use getAdminSession() instead.
import "server-only";
import {
  CUSTOMER_ROLE,
  isBlockedValue,
  USER_COLLECTION,
} from "@/lib/customer-store";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

type CustomerCheck = { uid: string } | { error: string; status: 401 | 403 };

// The app must send the header "Authorization: Bearer <Firebase ID token>".
// Use it at the start of every customer route:
//
//   const customer = await requireActiveCustomer(request);
//   if ("error" in customer) {
//     return NextResponse.json({ error: customer.error }, { status: customer.status });
//   }
export async function requireActiveCustomer(
  request: Request,
): Promise<CustomerCheck> {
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

  // Read on every request, so blocking takes effect immediately.
  // If this read fails, the error stops the request.
  const user = (await adminDb.collection(USER_COLLECTION).doc(uid).get()).data();

  if (!user || user.role !== CUSTOMER_ROLE) {
    return { error: "A customer account is required.", status: 403 };
  }
  if (isBlockedValue(user.isBlocked)) {
    return { error: "Your account has been blocked.", status: 403 };
  }

  return { uid };
}
