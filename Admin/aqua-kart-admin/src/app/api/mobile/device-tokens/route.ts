import { NextResponse } from "next/server";
import { USER_COLLECTION } from "@/lib/customer-store";
import {
  isDeviceToken,
  PLATFORMS,
  saveDeviceToken,
} from "@/lib/device-token-store";
import { adminDb } from "@/lib/firebase-admin";
import { verifyMobileToken } from "@/lib/mobile-auth";
import { toMobileProfile } from "@/lib/mobile-profile";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Saves this device's push token for the signed-in customer or dealer
export async function POST(request: Request) {
  const check = await verifyMobileToken(request);

  if ("error" in check) {
    return errorResponse(check.error, check.status);
  }

  // The UID comes from the verified token, never from the request body
  const { uid, admin } = check.user;
  const body = await request.json().catch(() => null);

  if (!isDeviceToken(body?.token) || !PLATFORMS.includes(body?.platform)) {
    return errorResponse("A valid token and platform are required.", 400);
  }

  try {
    const data = (
      await adminDb.collection(USER_COLLECTION).doc(uid).get()
    ).data();

    if (admin === true || !data || !toMobileProfile(uid, data)) {
      return errorResponse("A customer or dealer account is required.", 403);
    }

    await saveDeviceToken(uid, body.token, body.platform);

    return NextResponse.json({ success: true });
  } catch (error) {
    // The token itself is never logged
    console.error("Could not save a device token:", error);
    return errorResponse("Could not register this device.", 500);
  }
}
