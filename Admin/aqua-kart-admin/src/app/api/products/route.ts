// Admin only: these responses include dealer (wholesale) prices
import { Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { CATEGORY_COLLECTION, PRODUCT_COLLECTION } from "@/lib/category-store";
import { adminDb } from "@/lib/firebase-admin";
import { PRICE_ORDER_MESSAGE } from "@/lib/product-rules";
import {
  DEALER_PRICE_COLLECTION,
  isCompleteProduct,
  readProductChanges,
  toProduct,
} from "@/lib/product-store";
import { getAdminSession } from "@/lib/session";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Get all products with their wholesale prices
export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    const [productSnapshot, priceSnapshot] = await Promise.all([
      adminDb.collection(PRODUCT_COLLECTION).get(),
      adminDb.collection(DEALER_PRICE_COLLECTION).get(),
    ]);

    // Find each dealer price quickly by its product ID
    const prices = new Map(
      priceSnapshot.docs.map((document) => [document.id, document.data()]),
    );

    const products = productSnapshot.docs.map((document) =>
      toProduct(document.id, document.data(), prices.get(document.id)),
    );

    return NextResponse.json(products);
  } catch (error) {
    console.error("Could not fetch products:", error);
    return errorResponse("Failed to fetch products.", 500);
  }
}

// Create a product and its dealer price
export async function POST(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  const body = await request.json().catch(() => null);

  if (!body) {
    return errorResponse("Invalid request body.", 400);
  }

  const result = readProductChanges(body);

  if ("error" in result) {
    return errorResponse(result.error, 400);
  }
  if (!isCompleteProduct(result.changes)) {
    return errorResponse("Please fill in all product fields.", 400);
  }

  // wholesalePrice is taken out, so it is not saved in the product document
  const { wholesalePrice, ...productFields } = result.changes;

  if (wholesalePrice >= productFields.retailPrice) {
    return errorResponse(PRICE_ORDER_MESSAGE, 400);
  }

  try {
    const now = Timestamp.now();
    // Not featured unless the admin asked for it
    const newProduct = {
      isFeatured: false,
      ...productFields,
      createdAt: now,
      updatedAt: now,
    };
    const newPrice = { wholesalePrice, updatedAt: now };

    const productRef = adminDb.collection(PRODUCT_COLLECTION).doc();
    const priceRef = adminDb
      .collection(DEALER_PRICE_COLLECTION)
      .doc(productRef.id);
    const categoryRef = adminDb
      .collection(CATEGORY_COLLECTION)
      .doc(productFields.categoryId);

    // A transaction saves both documents or neither of them. Reading the
    // category here stops it being deleted while the product is saved.
    const categoryError = await adminDb.runTransaction(async (transaction) => {
      const category = await transaction.get(categoryRef);

      if (!category.exists) {
        return "The selected category does not exist.";
      }
      if (category.data()?.isActive !== true) {
        return "The selected category is inactive.";
      }

      transaction.create(productRef, newProduct);
      transaction.set(priceRef, newPrice);
      return "";
    });

    if (categoryError) {
      return errorResponse(categoryError, 400);
    }

    return NextResponse.json(toProduct(productRef.id, newProduct, newPrice), {
      status: 201,
    });
  } catch (error) {
    console.error("Could not create the product:", error);
    return errorResponse("Failed to create the product.", 500);
  }
}
