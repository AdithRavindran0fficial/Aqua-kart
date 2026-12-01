import { Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import {
  CATEGORY_COLLECTION,
  categoryNameLock,
  isCategoryNameTaken,
} from "@/lib/category-store";
import { adminDb } from "@/lib/firebase-admin";
import { getAdminSession } from "@/lib/session";
import type { Category } from "@/types/category";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Firestore returns a Timestamp object. The browser needs a text date.
function toIsoString(value: unknown) {
  return value instanceof Timestamp ? value.toDate().toISOString() : "";
}

// Get all categories
export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    const snapshot = await adminDb.collection(CATEGORY_COLLECTION).get();

    const categories: Category[] = snapshot.docs.map((document) => {
      const data = document.data();

      return {
        id: document.id,
        name: data.name ?? "",
        imageUrl: data.imageUrl ?? "",
        createdDate: toIsoString(data.createdDate),
        updatedAt: toIsoString(data.updatedAt),
        isActive: data.isActive === true,
      };
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error("Could not fetch categories:", error);
    return errorResponse("Failed to fetch categories.", 500);
  }
}

// Create a category
export async function POST(request: Request) {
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

  if (typeof name !== "string" || name.trim() === "") {
    return errorResponse("Category name is required.", 400);
  }
  if (typeof imageUrl !== "string") {
    return errorResponse("Image URL must be text.", 400);
  }
  if (typeof isActive !== "boolean") {
    return errorResponse("Active status must be true or false.", 400);
  }

  try {
    const now = Timestamp.now();

    // Only these fields are saved, even if the request contains more
    const newCategory = {
      name: name.trim(),
      imageUrl: imageUrl.trim(),
      isActive,
      createdDate: now,
      updatedAt: now,
    };

    // doc() with no argument creates an automatically generated ID
    const documentRef = adminDb.collection(CATEGORY_COLLECTION).doc();

    // A transaction does the name check and the save as one step
    const isDuplicate = await adminDb.runTransaction(async (transaction) => {
      // All reads must come before any writes
      await transaction.get(categoryNameLock);

      if (await isCategoryNameTaken(transaction, newCategory.name)) {
        return true;
      }

      transaction.create(documentRef, newCategory);
      transaction.set(categoryNameLock, { updatedAt: now });
      return false;
    });

    if (isDuplicate) {
      return errorResponse("A category with this name already exists.", 409);
    }

    const category: Category = {
      ...newCategory,
      id: documentRef.id,
      createdDate: toIsoString(now),
      updatedAt: toIsoString(now),
    };

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error("Could not create the category:", error);
    return errorResponse("Failed to create the category.", 500);
  }
}
