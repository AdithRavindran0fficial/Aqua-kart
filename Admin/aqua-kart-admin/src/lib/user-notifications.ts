// Sends one push notification to one user (for example "your dealer account was
// approved"). It reuses the sender that the Notifications page uses, so the message
// is also saved in the user's in-app inbox.
import "server-only";
import { sendToRecipients } from "@/lib/notification-sender";

// "key" makes the send safe to repeat: the same key never notifies twice.
// A failure here is only logged, because the admin's action already succeeded.
export async function notifyUser(
  userId: string,
  title: string,
  body: string,
  key: string,
  orderId?: string,
) {
  try {
    await sendToRecipients(
      [userId],
      { title, body, ...(orderId ? { orderId } : {}) },
      key.slice(0, 64),
    );
  } catch (error) {
    console.error("Could not send a notification:", error);
  }
}
