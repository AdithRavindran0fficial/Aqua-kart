// Admin only: these responses include dealer (wholesale) prices
import { Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { CATEGORY_COLLECTION, PRODUCT_COLLECTION } from "@/lib/category-store";
import { adminDb } from "@/lib/firebase-admin";
import { PRICE_ORDER_MESSAGE } from "@/lib/product-rules";
import {
  DEALER_PRICE_COLLECTION,
  isValidId,
  readProductChanges,
  toProduct,
} from "@/lib/product-store";
import { getAdminSession } from "@/lib/session";

// The [id] folder name becomes params.id
interface RouteContext {
  params: Promise<{ id: string }>;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function productRefs(id: string) {
  return {
    productRef: adminDb.collection(PRODUCT_COLLECTION).doc(id),
    priceRef: adminDb.collection(DEALER_PRICE_COLLECTION).doc(id),
  };
}

// Get one product with its wholesale price
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Product not found.", 404);
    }

    const { productRef, priceRef } = productRefs(id);
    const [product, price] = await Promise.all([
      productRef.get(),
      priceRef.get(),
    ]);
    const data = product.data();

    if (!data) {
      return errorResponse("Product not found.", 404);
    }

    return NextResponse.json(toProduct(id, data, price.data()));
  } catch (error) {
    console.error("Could not fetch the product:", error);
    return errorResponse("Failed to fetch the product.", 500);
  }
}

// Update a product and, if sent, its wholesale price
export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  const body = await request.json().catch(() => null);

  if (!body) {
    return errorResponse("Invalid request body.", 400);
  }

  const input = readProductChanges(body);

  if ("error" in input) {
    return errorResponse(input.error, 400);
  }
  if (Object.keys(input.changes).length === 0) {
    return errorResponse("No fields to update.", 400);
  }

  // wholesalePrice is saved separately from the product fields
  const { wholesalePrice, ...productChanges } = input.changes;

  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Product not found.", 404);
    }

    const { productRef, priceRef } = productRefs(id);
    const now = Timestamp.now();

    const result = await adminDb.runTransaction(async (transaction) => {
      // All reads must come before any writes
      const productData = (await transaction.get(productRef)).data();

      if (!productData) {
        return { error: "Product not found.", status: 404 };
      }

      const priceData = (await transaction.get(priceRef)).data();
      const newCategoryId = productChanges.categoryId;

      if (newCategoryId !== undefined) {
        const category = await transaction.get(
          adminDb.collection(CATEGORY_COLLECTION).doc(newCategoryId),
        );

        if (!category.exists) {
          return {
            error: "The selected category does not exist.",
            status: 400,
          };
        }
        // A product may stay in its inactive category, but not move into one
        if (
          newCategoryId !== productData.categoryId &&
          category.data()?.isActive !== true
        ) {
          return { error: "The selected category is inactive.", status: 400 };
        }
      }

      // Compare the prices as they will be after this update
      if (
        wholesalePrice !== undefined ||
        productChanges.retailPrice !== undefined
      ) {
        const retail = productChanges.retailPrice ?? productData.retailPrice;
        const wholesale = wholesalePrice ?? priceData?.wholesalePrice;

        if (typeof wholesale === "number" && wholesale >= retail) {
          return { error: PRICE_ORDER_MESSAGE, status: 400 };
        }
      }

      const updatedProduct = {
        ...productData,
        ...productChanges,
        updatedAt: now,
      };
      let updatedPrice = priceData;

      // createdAt is not included, so Firestore keeps the original value
      transaction.update(productRef, { ...productChanges, updatedAt: now });

      if (
        wholesalePrice !== undefined &&
        wholesalePrice !== priceData?.wholesalePrice
      ) {
        updatedPrice = { wholesalePrice, updatedAt: now };
        // merge keeps any other fields in the dealer price document
        transaction.set(priceRef, updatedPrice, { merge: true });
      }

      return { product: toProduct(id, updatedProduct, updatedPrice) };
    });

    if ("error" in result) {
      return errorResponse(result.error as string, result.status as number);
    }

    return NextResponse.json(result.product);
  } catch (error) {
    console.error("Could not update the product:", error);
    return errorResponse("Failed to update the product.", 500);
  }
}

// "Delete" only deactivates the product, so old orders can still refer to it.
// Its dealer price is kept too.
export async function DELETE(_request: Request, { params }: RouteContext) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return errorResponse("Product not found.", 404);
    }

    const { productRef } = productRefs(id);

    const found = await adminDb.runTransaction(async (transaction) => {
      const product = await transaction.get(productRef);

      if (!product.exists) {
        return false;
      }

      transaction.update(productRef, {
        isActive: false,
        updatedAt: Timestamp.now(),
      });
      return true;
    });

    if (!found) {
      return errorResponse("Product not found.", 404);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not deactivate the product:", error);
    return errorResponse("Failed to deactivate the product.", 500);
  }
}
