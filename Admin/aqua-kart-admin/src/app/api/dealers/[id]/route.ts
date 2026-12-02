import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { USER_COLLECTION } from "@/lib/customer-store";
import { DEALER_ROLE, toDealer } from "@/lib/dealer-store";
import { adminDb } from "@/lib/firebase-admin";
import { isValidId } from "@/lib/product-store";
import { getAdminSession } from "@/lib/session";
import { notifyUser } from "@/lib/user-notifications";
import type { DealerAction } from "@/types/dealer";

const ACTIONS: DealerAction[] = ["approve", "reject", "block", "unblock"];

// The push title and message for each action
const DEALER_TEXT: { [action in DealerAction]: (reason: string) => [string, string] } = {
  approve: () => [
    "Dealer account approved",
    "Your dealer account was approved. You can now see wholesale prices.",
  ],
  reject: (reason) => [
    "Dealer account rejected",
    reason
      ? `Your dealer request was rejected: ${reason}`
      : "Your dealer request was rejected.",
  ],
  block: () => [
    "Account blocked",
    "Your account was blocked. Please contact support.",
  ],
  unblock: () => ["Account unblocked", "Your account is active again."],
};
const REASON_LIMIT = 500;

// The [id] folder name becomes params.id (the dealer's Firebase UID)
interface RouteContext {
  params: Promise<{ id: string }>;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// The exact fields each action changes. Nothing from the request body is
// copied into the document except the cleaned rejection reason.
function getUpdates(action: DealerAction, reason: string) {
  const now = Timestamp.now();

  if (action === "approve") {
    return {
      dealerStatus: "approved",
      approvedAt: now,
      updatedAt: now,
      rejectedAt: FieldValue.delete(),
      rejectionReason: FieldValue.delete(),
    };
  }
  if (action === "reject") {
    return {
      dealerStatus: "rejected",
      rejectedAt: now,
      updatedAt: now,
      // An old reason is removed if no new one is given
      rejectionReason: reason || FieldValue.delete(),
    };
  }
  // Blocking does not change dealerStatus
  return { isBlocked: action === "block", updatedAt: now };
}

// Get one dealer (admin only)
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Dealer not found.", 404);
    }

    const data = (
      await adminDb.collection(USER_COLLECTION).doc(id).get()
    ).data();

    // A customer or admin is treated as "not found"
    if (!data || data.role !== DEALER_ROLE) {
      return errorResponse("Dealer not found.", 404);
    }

    return NextResponse.json(toDealer(id, data));
  } catch (error) {
    console.error("Could not fetch the dealer:", error);
    return errorResponse("Failed to fetch the dealer.", 500);
  }
}

// Approve, reject, block or unblock a dealer (admin only)
export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return errorResponse("Invalid request body.", 400);
  }

  const action = ACTIONS.find((item) => item === body.action);

  if (!action) {
    return errorResponse(
      "action must be approve, reject, block or unblock.",
      400,
    );
  }

  // Only a rejection may include a reason
  const allowedKeys =
    action === "reject" ? ["action", "rejectionReason"] : ["action"];

  if (Object.keys(body).some((key) => !allowedKeys.includes(key))) {
    return errorResponse("The request contains fields that are not allowed.", 400);
  }

  const reason = body.rejectionReason ?? "";

  if (typeof reason !== "string" || reason.trim().length > REASON_LIMIT) {
    return errorResponse(
      `The rejection reason must be text of up to ${REASON_LIMIT} characters.`,
      400,
    );
  }

  try {
    const { id } = await params;

    if (id === session.uid) {
      return errorResponse("You cannot change your own account.", 403);
    }
    if (!isValidId(id)) {
      return errorResponse("Dealer not found.", 404);
    }

    const userRef = adminDb.collection(USER_COLLECTION).doc(id);
    const updates = getUpdates(action, reason.trim());

    // A transaction checks the role and status, then updates, in one step
    const result = await adminDb.runTransaction(async (transaction) => {
      const user = (await transaction.get(userRef)).data();

      if (!user || user.role !== DEALER_ROLE) {
        return { error: "Dealer not found.", status: 404 };
      }
      // Repeating these would overwrite the original date
      if (action === "approve" && user.dealerStatus === "approved") {
        return { error: "This dealer is already approved.", status: 409 };
      }
      if (action === "reject" && user.dealerStatus === "rejected") {
        return { error: "This dealer is already rejected.", status: 409 };
      }

      transaction.update(userRef, updates);
      // Deleted fields become empty text in toDealer()
      return { dealer: toDealer(id, { ...user, ...updates }) };
    });

    if ("error" in result) {
      return errorResponse(result.error as string, result.status as number);
    }

    // Tell the dealer what happened. This never throws.
    const [title, message] = DEALER_TEXT[action](reason.trim());

    await notifyUser(
      id,
      title,
      message,
      // Time in the key: a dealer can be blocked and unblocked many times
      `dealer-${action}-${id}-${Date.now()}`,
    );

    return NextResponse.json(result.dealer);
  } catch (error) {
    console.error("Could not update the dealer:", error);
    return errorResponse("Failed to update the dealer.", 500);
  }
}
