// Saves the device tokens used for push notifications.
//
//   users/{uid}/fcmTokens/{tokenId}   the tokens of one user, read by the sender
//   deviceTokenOwners/{tokenId}       which user a device currently belongs to
import "server-only";
import { createHash } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { TOKEN_COLLECTION } from "@/lib/notification-sender";

const OWNER_COLLECTION = "deviceTokenOwners";
export const PLATFORMS = ["android", "ios"];

// FCM tokens are long text without spaces
export function isDeviceToken(value: unknown): value is string {
  return typeof value === "string" && /^[^\s]{20,4096}$/.test(value);
}

// The same token always gets the same ID, so it is never saved twice
function getTokenId(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function tokenRef(uid: string, tokenId: string) {
  return adminDb
    .collection(USER_COLLECTION)
    .doc(uid)
    .collection(TOKEN_COLLECTION)
    .doc(tokenId);
}

export async function saveDeviceToken(
  uid: string,
  token: string,
  platform: string,
) {
  const tokenId = getTokenId(token);
  const ownerRef = adminDb.collection(OWNER_COLLECTION).doc(tokenId);
  const ref = tokenRef(uid, tokenId);

  await adminDb.runTransaction(async (transaction) => {
    // All reads must come before any writes
    const owner = (await transaction.get(ownerRef)).data();
    const saved = (await transaction.get(ref)).data();
    const now = Timestamp.now();

    // Another account used this device before. It must stop receiving messages here.
    if (owner && owner.userId !== uid) {
      transaction.set(
        tokenRef(String(owner.userId), tokenId),
        { isActive: false, updatedAt: now },
        { merge: true },
      );
    }

    transaction.set(ref, {
      token,
      platform,
      isActive: true,
      createdAt: saved?.createdAt ?? now,
      updatedAt: now,
    });
    transaction.set(ownerRef, { userId: uid, updatedAt: now });
  });
}

// Only the user's own copy can be changed
export async function deactivateDeviceToken(uid: string, token: string) {
  const ref = tokenRef(uid, getTokenId(token));

  await adminDb.runTransaction(async (transaction) => {
    if ((await transaction.get(ref)).exists) {
      transaction.update(ref, { isActive: false, updatedAt: Timestamp.now() });
    }
  });
}
