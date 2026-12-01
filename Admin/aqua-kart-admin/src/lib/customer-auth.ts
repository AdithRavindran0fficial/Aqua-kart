// Authorization for customer (mobile app) API routes, such as placing an order.
// Admin routes use getAdminSession() instead.
import "server-only";
import {
  CUSTOMER_ROLE,
  isBlockedValue,
  USER_COLLECTION,
} from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { verifyMobileToken } from "@/lib/mobile-auth";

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
  const check = await verifyMobileToken(request);

  if ("error" in check) {
    return check;
  }

  const { uid } = check.user;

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
