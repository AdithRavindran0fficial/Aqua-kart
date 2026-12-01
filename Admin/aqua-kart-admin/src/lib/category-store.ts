// Server-side helpers shared by the category API routes
import "server-only";
import type { Transaction } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";

export const CATEGORY_COLLECTION = "categories";
export const PRODUCT_COLLECTION = "products";

// Every transaction that sets a category name reads and writes this one document.
// If two requests run at the same time, Firestore makes the second one wait or
// retry, so it sees the category saved by the first one.
export const categoryNameLock = adminDb.collection("locks").doc("categoryNames");

// "  Filters " and "filters" count as the same name
function normalizeName(name: string) {
  return name.trim().toLowerCase();
}

// Checks every category, because Firestore cannot search without matching case.
// "ignoreId" is the category being updated.
export async function isCategoryNameTaken(
  transaction: Transaction,
  name: string,
  ignoreId?: string,
) {
  const snapshot = await transaction.get(
    adminDb.collection(CATEGORY_COLLECTION),
  );

  return snapshot.docs.some(
    (document) =>
      document.id !== ignoreId &&
      normalizeName(String(document.data().name ?? "")) === normalizeName(name),
  );
}
