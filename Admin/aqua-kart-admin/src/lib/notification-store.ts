// Server-side helpers for notification data
import "server-only";
import type { DocumentData } from "firebase-admin/firestore";
import {
  BODY_LIMIT,
  isSingleRecipient,
  TARGET_TYPES,
  TITLE_LIMIT,
} from "@/lib/notification-rules";
import { toIsoString } from "@/lib/order-store";
import { isValidId } from "@/lib/product-store";
import type { AppNotification, SendRequest } from "@/types/notification";

export const NOTIFICATION_COLLECTION = "notifications";

const ALLOWED_FIELDS = ["targetType", "userId", "title", "body", "requestId"];

function toText(value: unknown) {
  return typeof value === "string" ? value : "";
}

// "user" is the recipient's profile, if it still exists
export function toNotification(
  id: string,
  data: DocumentData,
  user: DocumentData | undefined,
): AppNotification {
  return {
    id,
    userId: toText(data.userId),
    title: toText(data.title),
    body: toText(data.body),
    deliveryStatus:
      data.deliveryStatus === "sent" || data.deliveryStatus === "failed"
        ? data.deliveryStatus
        : "pending",
    isRead: data.isRead === true,
    createdAt: toIsoString(data.createdAt),
    sentAt: toIsoString(data.sentAt),
    errorMessage: toText(data.errorMessage),
    recipient: {
      name: toText(user?.name),
      email: toText(user?.email),
      role: toText(user?.role),
      found: user !== undefined,
    },
  };
}

// Checks the body of a send request. Returns the cleaned values or an error.
// Fields such as role or sender are not allowed.
export function readSendRequest(
  body: unknown,
): { request: SendRequest } | { error: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { error: "Invalid request body." };
  }

  const map = body as { [key: string]: unknown };

  if (Object.keys(map).some((key) => !ALLOWED_FIELDS.includes(key))) {
    return { error: `Send only ${ALLOWED_FIELDS.join(", ")}.` };
  }

  const targetType = TARGET_TYPES.find((type) => type === map.targetType);

  if (!targetType) {
    return { error: `targetType must be one of: ${TARGET_TYPES.join(", ")}.` };
  }

  const { userId, requestId } = map;

  if (isSingleRecipient(targetType) && !isValidId(userId)) {
    return { error: "Please choose a recipient." };
  }
  if (!isSingleRecipient(targetType) && userId !== undefined) {
    return { error: "userId is not allowed when sending to a whole group." };
  }

  const title = toText(map.title).trim();
  const message = toText(map.body).trim();

  if (title === "" || title.length > TITLE_LIMIT) {
    return { error: `Title is required, up to ${TITLE_LIMIT} characters.` };
  }
  if (message === "" || message.length > BODY_LIMIT) {
    return { error: `Message is required, up to ${BODY_LIMIT} characters.` };
  }
  if (
    requestId !== undefined &&
    (typeof requestId !== "string" || !/^[A-Za-z0-9-]{8,64}$/.test(requestId))
  ) {
    return { error: "requestId must be 8 to 64 letters, numbers or dashes." };
  }

  return {
    request: {
      targetType,
      userId: userId as string | undefined,
      title,
      body: message,
      requestId: requestId as string | undefined,
    },
  };
}
