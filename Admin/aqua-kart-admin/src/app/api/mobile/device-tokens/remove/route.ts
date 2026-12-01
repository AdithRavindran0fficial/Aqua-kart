import { NextResponse } from "next/server";
import { deactivateDeviceToken, isDeviceToken } from "@/lib/device-token-store";
import { verifyMobileToken } from "@/lib/mobile-auth";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Stops push notifications to this device, for example when signing out.
// POST is used so that the token is sent in the body and not in the address.
export async function POST(request: Request) {
  const check = await verifyMobileToken(request);

  if ("error" in check) {
    return errorResponse(check.error, check.status);
  }

  const body = await request.json().catch(() => null);

  if (!isDeviceToken(body?.token)) {
    return errorResponse("A valid token is required.", 400);
  }

  try {
    await deactivateDeviceToken(check.user.uid, body.token);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not remove a device token:", error);
    return errorResponse("Could not remove this device.", 500);
  }
}
