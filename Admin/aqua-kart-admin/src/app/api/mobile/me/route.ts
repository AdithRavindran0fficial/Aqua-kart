import { NextResponse } from "next/server";
import { USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { verifyMobileToken } from "@/lib/mobile-auth";
import { toMobileProfile } from "@/lib/mobile-profile";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// The signed-in user's own profile. The app uses it to choose which screens to
// show. Blocked and unapproved users can read it, so they can see their status.
export async function GET(request: Request) {
  const check = await verifyMobileToken(request);

  if ("error" in check) {
    return errorResponse(check.error, check.status);
  }

  const { uid, admin } = check.user;

  if (admin === true) {
    return errorResponse("Admin accounts cannot use the mobile app.", 403);
  }

  try {
    const data = (
      await adminDb.collection(USER_COLLECTION).doc(uid).get()
    ).data();

    // The app then asks the user to complete registration
    if (!data) {
      return errorResponse("Profile not found.", 404);
    }

    const profile = toMobileProfile(uid, data);

    if (!profile) {
      return errorResponse("This account cannot use the mobile app.", 403);
    }

    return NextResponse.json(profile);
  } catch (error) {
    console.error("Could not fetch the profile:", error);
    return errorResponse("Failed to load your profile.", 500);
  }
}
