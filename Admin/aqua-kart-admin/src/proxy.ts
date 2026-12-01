import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";

// A quick first check that runs before any dashboard page: visitors without a
// session cookie go straight to the login page.
// It does not prove the cookie is valid. Pages still call requireAdmin(), and
// API routes still call getAdminSession().
export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE_NAME)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // "/dashboard" and everything under it
  matcher: "/dashboard/:path*",
};
