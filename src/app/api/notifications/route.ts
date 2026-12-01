// Admin only. There are no public notification endpoints.
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { DELIVERY_STATUSES } from "@/lib/notification-rules";
import { findRecipients, sendToRecipients } from "@/lib/notification-sender";
import {
  NOTIFICATION_COLLECTION,
  readSendRequest,
  toNotification,
} from "@/lib/notification-store";
import { getDocumentsById } from "@/lib/service-store";
import { getAdminSession } from "@/lib/session";
import type { SendSummary } from "@/types/notification";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Accepts only real dates written as YYYY-MM-DD
function isDate(text: string) {
  const date = new Date(`${text}T00:00:00Z`);

  return (
    /^\d{4}-\d{2}-\d{2}$/.test(text) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(text)
  );
}

// Get notifications. Optional filters: deliveryStatus, isRead, search (title,
// message or recipient), dateFrom and dateTo (created date, in UTC)
export async function GET(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  const query = new URL(request.url).searchParams;
  const deliveryStatus = query.get("deliveryStatus");
  const isRead = query.get("isRead");
  const dateFrom = query.get("dateFrom");
  const dateTo = query.get("dateTo");
  const search = (query.get("search") ?? "").trim().toLowerCase();

  if (
    deliveryStatus !== null &&
    !DELIVERY_STATUSES.some((status) => status === deliveryStatus)
  ) {
    return errorResponse("Invalid deliveryStatus.", 400);
  }
  if (isRead !== null && isRead !== "true" && isRead !== "false") {
    return errorResponse("isRead must be true or false.", 400);
  }
  if (
    (dateFrom !== null && !isDate(dateFrom)) ||
    (dateTo !== null && !isDate(dateTo))
  ) {
    return errorResponse("Dates must be written as YYYY-MM-DD.", 400);
  }
  if (dateFrom !== null && dateTo !== null && dateFrom > dateTo) {
    return errorResponse("dateFrom cannot be after dateTo.", 400);
  }

  try {
    const snapshot = await adminDb.collection(NOTIFICATION_COLLECTION).get();
    const users = await getDocumentsById(
      USER_COLLECTION,
      snapshot.docs.map((document) => document.data().userId),
    );

    const notifications = snapshot.docs
      .map((document) => {
        const data = document.data();
        return toNotification(document.id, data, users.get(data.userId));
      })
      // Filtering here handles missing fields and needs no extra indexes
      .filter((item) => {
        const day = item.createdAt.slice(0, 10);

        return (
          (deliveryStatus === null ||
            item.deliveryStatus === deliveryStatus) &&
          (isRead === null || item.isRead === (isRead === "true")) &&
          (dateFrom === null || day >= dateFrom) &&
          (dateTo === null || (day !== "" && day <= dateTo)) &&
          [
            item.title,
            item.body,
            item.recipient.name,
            item.recipient.email,
          ].some((text) => text.toLowerCase().includes(search))
        );
      })
      // Newest first
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return NextResponse.json(notifications);
  } catch (error) {
    console.error("Could not fetch notifications:", error);
    return errorResponse("Failed to fetch notifications.", 500);
  }
}

// Describes the result without claiming that a device showed the message
function describe(summary: SendSummary) {
  const { total, sent, failed, skipped, pending } = summary;

  if (skipped === total) {
    return "This request was already processed. Nothing was sent again.";
  }

  const parts = [
    `Accepted by the push service for ${sent} of ${total} recipient(s).`,
  ];

  if (failed > 0) parts.push(`${failed} failed.`);
  if (pending > 0) parts.push(`${pending} could not be confirmed.`);
  if (skipped > 0) parts.push(`${skipped} already processed.`);

  return parts.join(" ");
}

// Send a notification
export async function POST(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  const input = readSendRequest(await request.json().catch(() => null));

  if ("error" in input) {
    return errorResponse(input.error, 400);
  }

  const { targetType, userId, title, body, requestId } = input.request;

  try {
    const recipients = await findRecipients(targetType, userId);

    if ("error" in recipients) {
      return errorResponse(recipients.error, recipients.status);
    }

    const summary = await sendToRecipients(
      recipients.userIds,
      { title, body },
      requestId ?? randomUUID(),
    );
    const message = describe(summary);

    // Server log only: who sent what to how many people
    console.info(
      `Notification sent by admin ${session.uid} to ${targetType}:`,
      summary,
    );

    if (summary.sent > 0) {
      return NextResponse.json(
        { success: true, message, summary },
        { status: 201 },
      );
    }
    if (summary.skipped === summary.total) {
      return NextResponse.json({ success: true, message, summary });
    }

    // Nothing was accepted, so this is not reported as success
    return NextResponse.json(
      { success: false, error: message, summary },
      { status: 502 },
    );
  } catch (error) {
    console.error("Could not send the notification:", error);
    return errorResponse("Failed to send the notification.", 500);
  }
}
