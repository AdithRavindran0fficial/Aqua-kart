import { Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { verifyMobileToken } from "@/lib/mobile-auth";
import { toMobileProfile } from "@/lib/mobile-profile";
import { validateRegistration } from "@/lib/registration-rules";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Creates the profile of a newly signed-up customer or dealer.
// The app first creates the account with Firebase Authentication.
export async function POST(request: Request) {
  const check = await verifyMobileToken(request);

  if ("error" in check) {
    return errorResponse(check.error, check.status);
  }

  // The UID and email come from the verified token, never from the request body
  const { uid, email, admin } = check.user;

  if (admin === true) {
    return errorResponse("Admin accounts cannot use the mobile app.", 403);
  }
  if (!email) {
    return errorResponse("An email address is required.", 400);
  }

  const result = validateRegistration(await request.json().catch(() => null));

  if ("error" in result) {
    return errorResponse(result.error, 400);
  }

  const { role, name, phone, businessName, businessAddress } = result.data;
  const now = Timestamp.now();

  const profile = {
    name,
    email,
    phone,
    role,
    isBlocked: false,
    createdAt: now,
    updatedAt: now,
    // A new dealer has no access until an admin approves them
    ...(role === "dealer"
      ? { businessName, businessAddress, dealerStatus: "pending" }
      : {}),
  };

  try {
    const userRef = adminDb.collection(USER_COLLECTION).doc(uid);

    // An existing profile is never overwritten, so a blocked or rejected user
    // cannot reset their status by registering again
    const created = await adminDb.runTransaction(async (transaction) => {
      if ((await transaction.get(userRef)).exists) {
        return false;
      }
      transaction.create(userRef, profile);
      return true;
    });

    if (!created) {
      return errorResponse("This account is already registered.", 409);
    }

    return NextResponse.json(toMobileProfile(uid, profile), { status: 201 });
  } catch (error) {
    console.error("Could not register the user:", error);
    return errorResponse("Registration failed. Please try again.", 500);
  }
}
