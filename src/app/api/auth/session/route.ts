import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase-admin";
import { SESSION_COOKIE_NAME, SESSION_DURATION_SECONDS } from "@/lib/session";

// A session can only be created right after the user typed their password
const MAX_SIGN_IN_AGE_SECONDS = 5 * 60;

// Blocks requests sent by other websites
function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  return origin !== null && URL.parse(origin)?.host === host;
}

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

// Login: exchange a Firebase ID token for a session cookie
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return errorResponse("Request not allowed.", 403);
  }

  const body = await request.json().catch(() => null);
  const idToken = body?.idToken;

  if (typeof idToken !== "string" || idToken === "") {
    return errorResponse("ID token is required.", 400);
  }

  try {
    // Firebase checks that the token is genuine, so its claims can be trusted
    const decoded = await adminAuth.verifyIdToken(idToken, true);

    if (decoded.admin !== true) {
      return errorResponse("This account does not have admin access.", 403);
    }

    const signInAge = Date.now() / 1000 - decoded.auth_time;

    if (signInAge > MAX_SIGN_IN_AGE_SECONDS) {
      return errorResponse("Please sign in again.", 401);
    }

    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: SESSION_DURATION_SECONDS * 1000, // milliseconds
    });

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
      httpOnly: true, // browser JavaScript cannot read it
      secure: process.env.NODE_ENV === "production", // HTTPS only when deployed
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_DURATION_SECONDS, // seconds
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Login failed:", error);
    return errorResponse("Could not sign in. Please try again.", 401);
  }
}

// Logout: end the session in Firebase and remove the cookie
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return errorResponse("Request not allowed.", 403);
  }

  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (sessionCookie) {
    try {
      const decoded = await adminAuth.verifySessionCookie(sessionCookie);
      // A copied cookie stops working too. This signs the admin out on all devices.
      await adminAuth.revokeRefreshTokens(decoded.uid);
    } catch (error) {
      console.error("Could not revoke the session:", error);
    }
  }

  cookieStore.delete(SESSION_COOKIE_NAME);

  return Response.json({ success: true });
}
