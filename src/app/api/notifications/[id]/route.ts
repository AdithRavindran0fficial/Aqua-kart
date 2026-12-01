import { NextResponse } from "next/server";
import { USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import {
  NOTIFICATION_COLLECTION,
  toNotification,
} from "@/lib/notification-store";
import { isValidId } from "@/lib/product-store";
import { getDocumentsById } from "@/lib/service-store";
import { getAdminSession } from "@/lib/session";

// The [id] folder name becomes params.id
interface RouteContext {
  params: Promise<{ id: string }>;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Get one notification with its recipient (admin only)
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Notification not found.", 404);
    }

    const data = (
      await adminDb.collection(NOTIFICATION_COLLECTION).doc(id).get()
    ).data();

    if (!data) {
      return errorResponse("Notification not found.", 404);
    }

    const users = await getDocumentsById(USER_COLLECTION, [data.userId]);

    return NextResponse.json(toNotification(id, data, users.get(data.userId)));
  } catch (error) {
    console.error("Could not fetch the notification:", error);
    return errorResponse("Failed to fetch the notification.", 500);
  }
}
