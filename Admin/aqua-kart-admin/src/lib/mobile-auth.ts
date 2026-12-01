// Reads and verifies the Firebase ID token sent by the mobile app
import "server-only";
import type { DecodedIdToken } from "firebase-admin/auth";
import { adminAuth } from "@/lib/firebase-admin";

type TokenCheck = { user: DecodedIdToken } | { error: string; status: 401 };

// The app must send the header "Authorization: Bearer <Firebase ID token>".
// This only proves who is signed in. To check the role as well, use
// requireActiveCustomer() or requireApprovedDealer().
export async function verifyMobileToken(request: Request): Promise<TokenCheck> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  if (!token) {
    return { error: "Please sign in.", status: 401 };
  }

  try {
    // "true" also rejects disabled users and revoked sessions
    return { user: await adminAuth.verifyIdToken(token, true) };
  } catch {
    return { error: "Please sign in again.", status: 401 };
  }
}
