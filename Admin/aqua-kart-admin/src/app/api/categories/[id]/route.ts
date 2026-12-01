import { Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import {
  CATEGORY_COLLECTION,
  categoryNameLock,
  isCategoryNameTaken,
  PRODUCT_COLLECTION,
} from "@/lib/category-store";
import { adminDb } from "@/lib/firebase-admin";
import { getAdminSession } from "@/lib/session";
import type { Category } from "@/types/category";

// The [id] folder name becomes params.id
interface RouteContext {
  params: Promise<{ id: string }>;
}

// The fields an admin is allowed to change. The "?" means a field is optional.
interface CategoryChanges {
  name?: string;
  imageUrl?: string;
  isActive?: boolean;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Firestore returns a Timestamp object. The browser needs a text date.
function toIsoString(value: unknown) {
  return value instanceof Timestamp ? value.toDate().toISOString() : "";
}

// Update a category
export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  // "body" is null if the request does not contain valid JSON
  const body = await request.json().catch(() => null);

  if (!body) {
    return errorResponse("Invalid request body.", 400);
  }

  const { name, imageUrl, isActive } = body;
  const changes: CategoryChanges = {};

  // "undefined" means the field was not sent, so it stays as it is
  if (name !== undefined) {
    if (typeof name !== "string" || name.trim() === "") {
      return errorResponse("Category name is required.", 400);
    }
    changes.name = name.trim();
  }
  if (imageUrl !== undefined) {
    if (typeof imageUrl !== "string") {
      return errorResponse("Image URL must be text.", 400);
    }
    changes.imageUrl = imageUrl.trim();
  }
  if (isActive !== undefined) {
    if (typeof isActive !== "boolean") {
      return errorResponse("Active status must be true or false.", 400);
    }
    changes.isActive = isActive;
  }

  if (Object.keys(changes).length === 0) {
    return errorResponse("No fields to update.", 400);
  }

  try {
    const { id } = await params;
    const documentRef = adminDb.collection(CATEGORY_COLLECTION).doc(id);
    const now = Timestamp.now();

    // A transaction does the checks and the update as one step
    const result = await adminDb.runTransaction(async (transaction) => {
      // All reads must come before any writes
      if (changes.name !== undefined) {
        await transaction.get(categoryNameLock);
      }

      const snapshot = await transaction.get(documentRef);

      if (!snapshot.exists) {
        return "not-found";
      }

      if (
        changes.name !== undefined &&
        (await isCategoryNameTaken(transaction, changes.name, id))
      ) {
        return "duplicate";
      }

      // createdDate is not included, so Firestore keeps the original value
      transaction.update(documentRef, { ...changes, updatedAt: now });

      if (changes.name !== undefined) {
        transaction.set(categoryNameLock, { updatedAt: now });
      }

      // The old values, with the changes applied on top
      return { ...snapshot.data(), ...changes } as Record<string, unknown>;
    });

    if (result === "not-found") {
      return errorResponse("Category not found.", 404);
    }
    if (result === "duplicate") {
      return errorResponse("A category with this name already exists.", 409);
    }

    const data = result as Record<string, unknown>;

    const category: Category = {
      id,
      name: String(data.name ?? ""),
      imageUrl: String(data.imageUrl ?? ""),
      createdDate: toIsoString(data.createdDate),
      updatedAt: toIsoString(now),
      isActive: data.isActive === true,
    };

    return NextResponse.json(category);
  } catch (error) {
    console.error("Could not update the category:", error);
    return errorResponse("Failed to update the category.", 500);
  }
}

// Delete a category
export async function DELETE(_request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    const { id } = await params;
    const documentRef = adminDb.collection(CATEGORY_COLLECTION).doc(id);
    // One matching product is enough to block the delete
    const productsQuery = adminDb
      .collection(PRODUCT_COLLECTION)
      .where("categoryId", "==", id)
      .limit(1);

    const result = await adminDb.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(documentRef);

      // Firestore does not report an error when deleting a missing document
      if (!snapshot.exists) {
        return "not-found";
      }

      const products = await transaction.get(productsQuery);

      if (!products.empty) {
        return "in-use";
      }

      transaction.delete(documentRef);
      return "deleted";
    });

    if (result === "not-found") {
      return errorResponse("Category not found.", 404);
    }
    if (result === "in-use") {
      return errorResponse(
        "This category is used by one or more products. Move those products to another category before deleting it.",
        409,
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not delete the category:", error);
    return errorResponse("Failed to delete the category.", 500);
  }
}
