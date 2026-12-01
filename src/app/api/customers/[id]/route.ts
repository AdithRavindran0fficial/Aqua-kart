import { NextResponse } from "next/server";
import {
  CUSTOMER_ROLE,
  toCustomer,
  USER_COLLECTION,
} from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { isValidId } from "@/lib/product-store";
import { getAdminSession } from "@/lib/session";

// The [id] folder name becomes params.id (the customer's Firebase UID)
interface RouteContext {
  params: Promise<{ id: string }>;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Get one customer (admin only)
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Customer not found.", 404);
    }

    const data = (
      await adminDb.collection(USER_COLLECTION).doc(id).get()
    ).data();

    // A dealer or admin is treated as "not found"
    if (!data || data.role !== CUSTOMER_ROLE) {
      return errorResponse("Customer not found.", 404);
    }

    return NextResponse.json(toCustomer(id, data));
  } catch (error) {
    console.error("Could not fetch the customer:", error);
    return errorResponse("Failed to fetch the customer.", 500);
  }
}

// Block or unblock a customer (admin only). The Auth account is not deleted.
export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return errorResponse("Invalid request body.", 400);
  }

  // isBlocked is the only field that may be sent
  if (Object.keys(body).some((key) => key !== "isBlocked")) {
    return errorResponse("Only isBlocked can be changed.", 400);
  }

  const { isBlocked } = body;

  if (typeof isBlocked !== "boolean") {
    return errorResponse("isBlocked must be true or false.", 400);
  }

  try {
    const { id } = await params;

    if (id === session.uid) {
      return errorResponse("You cannot change your own account.", 403);
    }
    if (!isValidId(id)) {
      return errorResponse("Customer not found.", 404);
    }

    const userRef = adminDb.collection(USER_COLLECTION).doc(id);

    // A transaction checks the role and updates in one step
    const data = await adminDb.runTransaction(async (transaction) => {
      const user = (await transaction.get(userRef)).data();

      if (!user || user.role !== CUSTOMER_ROLE) {
        return null;
      }

      transaction.update(userRef, { isBlocked });
      return { ...user, isBlocked };
    });

    if (!data) {
      return errorResponse("Customer not found.", 404);
    }

    return NextResponse.json(toCustomer(id, data));
  } catch (error) {
    console.error("Could not update the customer:", error);
    return errorResponse("Failed to update the customer.", 500);
  }
}
