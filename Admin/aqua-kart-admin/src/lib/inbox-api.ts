// The in-app notification inbox for customers and approved dealers
import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { requireCartOwner } from "@/lib/cart-auth";
import { adminDb } from "@/lib/firebase-admin";
import { readPaging } from "@/lib/order-input";
import { toIsoString } from "@/lib/order-store";
import { isValidId } from "@/lib/product-store";
import { NOTIFICATION_COLLECTION } from "@/lib/notification-store";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Notifications that could not be sent to a device are still shown here, because
// the inbox is the permanent copy.
function toInboxItem(id: string, data: FirebaseFirestore.DocumentData) {
  return {
    id,
    title: typeof data.title === "string" ? data.title : "",
    body: typeof data.body === "string" ? data.body : "",
    orderId: typeof data.orderId === "string" ? data.orderId : "",
    isRead: data.isRead === true,
    createdAt: toIsoString(data.createdAt),
  };
}

export async function handleInboxList(request: Request) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) return errorResponse(owner.error, owner.status);

  const query = new URL(request.url).searchParams;
  const paging = readPaging(query);
  const unreadOnly = query.get("unread") === "true";

  if ("error" in paging) return errorResponse(paging.error, 400);

  try {
    const snapshot = await adminDb
      .collection(NOTIFICATION_COLLECTION)
      .where("userId", "==", owner.uid)
      .get();

    const all = snapshot.docs.map((d) => toInboxItem(d.id, d.data()));
    const unreadCount = all.filter((item) => !item.isRead).length;
    const items = all
      .filter((item) => !unreadOnly || !item.isRead)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const start = (paging.page - 1) * paging.limit;

    return NextResponse.json({
      notifications: items.slice(start, start + paging.limit),
      unreadCount,
      page: paging.page,
      limit: paging.limit,
      total: items.length,
      hasMore: start + paging.limit < items.length,
    });
  } catch (error) {
    console.error("Could not fetch notifications:", error);
    return errorResponse("Failed to fetch notifications.", 500);
  }
}

export async function handleMarkRead(request: Request, id: string) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) return errorResponse(owner.error, owner.status);
  if (!isValidId(id)) return errorResponse("Notification not found.", 404);

  try {
    const ref = adminDb.collection(NOTIFICATION_COLLECTION).doc(id);
    const data = (await ref.get()).data();

    // The same answer for a missing notification and someone else's
    if (!data || data.userId !== owner.uid) {
      return errorResponse("Notification not found.", 404);
    }
    if (data.isRead !== true) {
      await ref.update({ isRead: true, readAt: Timestamp.now() });
    }

    return NextResponse.json({ id, isRead: true });
  } catch (error) {
    console.error("Could not mark a notification as read:", error);
    return errorResponse("Failed to update the notification.", 500);
  }
}

export async function handleMarkAllRead(request: Request) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) return errorResponse(owner.error, owner.status);

  try {
    const snapshot = await adminDb
      .collection(NOTIFICATION_COLLECTION)
      .where("userId", "==", owner.uid)
      .where("isRead", "==", false)
      .get();
    const now = Timestamp.now();

    // A batch holds up to 500 writes
    for (let start = 0; start < snapshot.docs.length; start += 500) {
      const batch = adminDb.batch();
      snapshot.docs
        .slice(start, start + 500)
        .forEach((d) => batch.update(d.ref, { isRead: true, readAt: now }));
      await batch.commit();
    }

    return NextResponse.json({ updated: snapshot.docs.length });
  } catch (error) {
    console.error("Could not mark notifications as read:", error);
    return errorResponse("Failed to update notifications.", 500);
  }
}
