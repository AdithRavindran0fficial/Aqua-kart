import { NextResponse } from "next/server";
import { USER_COLLECTION } from "@/lib/customer-store";
import { DEALER_ROLE, DEALER_STATUSES, toDealer } from "@/lib/dealer-store";
import { adminDb } from "@/lib/firebase-admin";
import { getAdminSession } from "@/lib/session";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Get dealers (admin only). Optional filters:
//   ?status=pending|approved|rejected  &blocked=true|false  &search=text
export async function GET(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  const query = new URL(request.url).searchParams;
  const status = query.get("status");
  const blocked = query.get("blocked");
  const search = (query.get("search") ?? "").trim().toLowerCase();

  if (status !== null && !DEALER_STATUSES.some((item) => item === status)) {
    return errorResponse("status must be pending, approved or rejected.", 400);
  }
  if (blocked !== null && blocked !== "true" && blocked !== "false") {
    return errorResponse("blocked must be true or false.", 400);
  }

  try {
    const snapshot = await adminDb
      .collection(USER_COLLECTION)
      .where("role", "==", DEALER_ROLE)
      .get();

    // Filtering here also handles documents with missing fields, and needs
    // no extra Firestore indexes
    const dealers = snapshot.docs
      .map((document) => toDealer(document.id, document.data()))
      .filter(
        (dealer) =>
          (status === null || dealer.dealerStatus === status) &&
          (blocked === null || dealer.isBlocked === (blocked === "true")) &&
          [dealer.name, dealer.businessName, dealer.email].some((text) =>
            text.toLowerCase().includes(search),
          ),
      );

    return NextResponse.json(dealers);
  } catch (error) {
    console.error("Could not fetch dealers:", error);
    return errorResponse("Failed to fetch dealers.", 500);
  }
}
