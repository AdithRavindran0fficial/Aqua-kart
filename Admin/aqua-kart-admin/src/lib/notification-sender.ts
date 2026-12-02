// Finds recipients and sends push notifications. Nothing here depends on the web
// request, so it can later be moved to a background job.
import "server-only";
import {
  Timestamp,
  type DocumentData,
  type DocumentReference,
} from "firebase-admin/firestore";
import type { Message, SendResponse } from "firebase-admin/messaging";
import { isBlockedValue, USER_COLLECTION } from "@/lib/customer-store";
import { adminDb, adminMessaging } from "@/lib/firebase-admin";
import { NOTIFICATION_COLLECTION } from "@/lib/notification-store";
import type { SendSummary, TargetType } from "@/types/notification";

export const TOKEN_COLLECTION = "fcmTokens";

// Recipients handled at the same time
const RECIPIENT_CHUNK_SIZE = 100;
// The most messages Firebase Cloud Messaging accepts in one call
const MESSAGE_CHUNK_SIZE = 500;

// These errors mean the token will never work again
const INVALID_TOKEN_CODES = [
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
];

// Safe messages. Raw Firebase errors are only written to the server log.
const NO_DEVICE = "No registered device.";
const TOKEN_READ_FAILED = "Could not read the device tokens.";
const INVALID_TOKEN = "The registered device token is no longer valid.";
const UNREACHABLE = "The push service could not be reached.";
const REJECTED = "The push service rejected the message.";

interface Content {
  title: string;
  body: string;
  // Set for notifications about an order
  orderId?: string;
}

interface DeviceToken {
  token: string;
  ref: DocumentReference;
}

interface PreparedRecipient {
  notificationRef: DocumentReference;
  tokens: DeviceToken[];
  // Set if nothing can be sent to this recipient
  problem: string;
}

type Prepared = PreparedRecipient | "skipped" | "failed";

// ---------- Who receives the message ----------

function isApprovedDealer(user: DocumentData) {
  return user.dealerStatus === "approved";
}

// Returns the user IDs to send to, or an error. Roles come from Firestore only.
export async function findRecipients(
  targetType: TargetType,
  userId?: string,
): Promise<{ userIds: string[] } | { error: string; status: number }> {
  const users = adminDb.collection(USER_COLLECTION);
  const isDealerTarget =
    targetType === "dealer" || targetType === "all_approved_dealers";
  const role = isDealerTarget ? "dealer" : "customer";

  if (targetType === "customer" || targetType === "dealer") {
    const user = (await users.doc(String(userId)).get()).data();

    if (!user) {
      return { error: "Recipient not found.", status: 404 };
    }
    if (user.role !== role) {
      return { error: `The recipient is not a ${role}.`, status: 400 };
    }
    if (isBlockedValue(user.isBlocked)) {
      return { error: "The recipient is blocked.", status: 409 };
    }
    if (isDealerTarget && !isApprovedDealer(user)) {
      return { error: "The dealer is not approved.", status: 409 };
    }

    return { userIds: [String(userId)] };
  }

  const snapshot = await users.where("role", "==", role).get();

  const userIds = snapshot.docs
    .filter((document) => {
      const user = document.data();
      return (
        !isBlockedValue(user.isBlocked) &&
        (!isDealerTarget || isApprovedDealer(user))
      );
    })
    .map((document) => document.id);

  if (userIds.length === 0) {
    return { error: "There are no eligible recipients.", status: 409 };
  }

  return { userIds };
}

// ---------- Sending ----------

function splitIntoChunks<Item>(items: Item[], size: number) {
  const chunks: Item[][] = [];

  for (let start = 0; start < items.length; start += size) {
    chunks.push(items.slice(start, start + size));
  }

  return chunks;
}

// Saves a pending notification and reads the recipient's active tokens
async function prepareRecipient(
  userId: string,
  content: Content,
  requestId: string,
): Promise<Prepared> {
  // The ID is fixed for this request and user, so it cannot be created twice
  const notificationRef = adminDb
    .collection(NOTIFICATION_COLLECTION)
    .doc(`${requestId}_${userId}`);

  try {
    await notificationRef.create({
      userId,
      title: content.title,
      body: content.body,
      ...(content.orderId ? { orderId: content.orderId } : {}),
      deliveryStatus: "pending",
      isRead: false,
      createdAt: Timestamp.now(),
    });
  } catch (error) {
    // Code 6 means the document already exists
    if ((error as { code?: number }).code === 6) {
      return "skipped";
    }
    console.error("Could not create a notification:", error);
    return "failed";
  }

  try {
    const snapshot = await adminDb
      .collection(USER_COLLECTION)
      .doc(userId)
      .collection(TOKEN_COLLECTION)
      .where("isActive", "==", true)
      .get();

    // A token saved twice receives only one message
    const tokens = new Map<string, DeviceToken>();

    for (const document of snapshot.docs) {
      const { token } = document.data();

      if (typeof token === "string" && token !== "") {
        tokens.set(token, { token, ref: document.ref });
      }
    }

    return {
      notificationRef,
      tokens: [...tokens.values()],
      problem: tokens.size === 0 ? NO_DEVICE : "",
    };
  } catch (error) {
    console.error("Could not read device tokens:", error);
    return { notificationRef, tokens: [], problem: TOKEN_READ_FAILED };
  }
}

// Sends the messages in groups. A null result means that group could not be sent.
async function sendMessages(messages: Message[]) {
  const results: (SendResponse | null)[] = [];

  for (const chunk of splitIntoChunks(messages, MESSAGE_CHUNK_SIZE)) {
    try {
      const response = await adminMessaging.sendEach(chunk);
      results.push(...response.responses);
    } catch (error) {
      console.error("Could not reach the push service:", error);
      results.push(...chunk.map(() => null));
    }
  }

  return results;
}

// Saves the final status of one notification
async function saveResult(
  recipient: PreparedRecipient,
  results: (SendResponse | null)[],
): Promise<"sent" | "failed" | "pending"> {
  const invalidTokens = recipient.tokens.filter((_, index) =>
    INVALID_TOKEN_CODES.includes(results[index]?.error?.code ?? ""),
  );

  for (const { ref } of invalidTokens) {
    try {
      await ref.update({ isActive: false, updatedAt: Timestamp.now() });
    } catch (error) {
      console.error("Could not deactivate a device token:", error);
    }
  }

  // One accepted device is enough
  const accepted = results.some((result) => result?.success);
  let errorMessage = recipient.problem;

  if (!accepted && !errorMessage) {
    if (results.every((result) => result === null)) {
      errorMessage = UNREACHABLE;
    } else if (invalidTokens.length === recipient.tokens.length) {
      errorMessage = INVALID_TOKEN;
    } else {
      errorMessage = REJECTED;
    }

    // Error codes help with debugging and contain no tokens
    console.error(
      "Push failed:",
      results.map((result) => result?.error?.code ?? "no response"),
    );
  }

  try {
    await recipient.notificationRef.update(
      accepted
        ? { deliveryStatus: "sent", sentAt: Timestamp.now() }
        : { deliveryStatus: "failed", errorMessage },
    );
  } catch (error) {
    console.error("Could not save the delivery status:", error);
    return "pending";
  }

  return accepted ? "sent" : "failed";
}

// Sends to every recipient. A problem with one does not stop the others.
export async function sendToRecipients(
  userIds: string[],
  content: Content,
  requestId: string,
): Promise<SendSummary> {
  const summary: SendSummary = {
    total: userIds.length,
    sent: 0,
    failed: 0,
    skipped: 0,
    pending: 0,
  };

  for (const chunk of splitIntoChunks(userIds, RECIPIENT_CHUNK_SIZE)) {
    const prepared = await Promise.all(
      chunk.map((userId) => prepareRecipient(userId, content, requestId)),
    );
    const recipients: PreparedRecipient[] = [];

    for (const item of prepared) {
      if (item === "skipped" || item === "failed") {
        summary[item] += 1;
      } else {
        recipients.push(item);
      }
    }

    const messages = recipients.flatMap((recipient) =>
      recipient.tokens.map(({ token }) => ({
        token,
        notification: { title: content.title, body: content.body },
        data: {
          notificationId: recipient.notificationRef.id,
          ...(content.orderId ? { orderId: content.orderId } : {}),
        },
      })),
    );
    const results = await sendMessages(messages);

    // The results are in the same order as the messages
    let next = 0;
    const saved = recipients.map((recipient) => {
      const own = results.slice(next, next + recipient.tokens.length);
      next += recipient.tokens.length;
      return saveResult(recipient, own);
    });

    for (const status of await Promise.all(saved)) {
      summary[status] += 1;
    }
  }

  return summary;
}
