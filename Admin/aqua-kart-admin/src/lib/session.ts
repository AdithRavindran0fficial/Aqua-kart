import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminAuth } from "@/lib/firebase-admin";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";
import type { AdminSession } from "@/types/auth";

export { SESSION_COOKIE_NAME };

// How long an admin stays signed in (Firebase allows up to 14 days)
export const SESSION_DURATION_SECONDS = 60 * 60 * 24; // 1 day

// For protected pages: returns the admin, or sends the visitor to the login page
export async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/login");
  }

  return session;
}

// Returns the signed-in admin, or null if there is no valid admin session.
// Call this in every protected API route.
export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionCookie) {
    return null;
  }

  try {
    // "true" also rejects disabled users and revoked sessions
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);

    if (decoded.admin !== true) {
      return null;
    }

    return { uid: decoded.uid, email: decoded.email ?? "" };
  } catch {
    return null;
  }
}
