import { NextResponse } from "next/server";
import {
  CUSTOMER_ROLE,
  toCustomer,
  USER_COLLECTION,
} from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { getAdminSession } from "@/lib/session";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Get all customers (admin only)
export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    // Dealers and admins are left out
    const snapshot = await adminDb
      .collection(USER_COLLECTION)
      .where("role", "==", CUSTOMER_ROLE)
      .get();

    const customers = snapshot.docs.map((document) =>
      toCustomer(document.id, document.data()),
    );

    return NextResponse.json(customers);
  } catch (error) {
    console.error("Could not fetch customers:", error);
    return errorResponse("Failed to fetch customers.", 500);
  }
}
