// Server-side helpers shared by the product API routes
import "server-only";
import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import {
  isValidPrice,
  isValidStock,
  RETAIL_PRICE_MESSAGE,
  STOCK_MESSAGE,
  WHOLESALE_PRICE_MESSAGE,
} from "@/lib/product-rules";
import type { Product, ProductInput } from "@/types/product";

// Dealer prices are kept apart from products, so customers cannot see them
export const DEALER_PRICE_COLLECTION = "dealerPrices";

// The fields sent in an update. The "?" means a field is optional.
export interface ProductChanges {
  name?: string;
  description?: string;
  imageUrl?: string;
  retailPrice?: number;
  wholesalePrice?: number;
  stockQuantity?: number;
  categoryId?: string;
  isActive?: boolean;
  // Shown on the home page of the mobile app
  isFeatured?: boolean;
}

// A Firestore document ID cannot be empty or contain "/"
export function isValidId(id: unknown): id is string {
  return typeof id === "string" && id.trim() !== "" && !id.includes("/");
}

// Checks the fields that were sent. Returns the cleaned values or an error message.
// Anything else in the request, such as id or createdAt, is ignored.
export function readProductChanges(
  body: Record<string, unknown>,
): { changes: ProductChanges } | { error: string } {
  const changes: ProductChanges = {};
  const {
    name,
    description,
    imageUrl,
    retailPrice,
    wholesalePrice,
    stockQuantity,
    categoryId,
    isActive,
    isFeatured,
  } = body;

  if (name !== undefined) {
    if (typeof name !== "string" || name.trim() === "") {
      return { error: "Product name is required." };
    }
    changes.name = name.trim();
  }
  if (description !== undefined) {
    if (typeof description !== "string" || description.trim() === "") {
      return { error: "Description is required." };
    }
    changes.description = description.trim();
  }
  if (imageUrl !== undefined) {
    if (
      typeof imageUrl !== "string" ||
      (imageUrl.trim() !== "" && !/^https?:\/\/\S+$/i.test(imageUrl.trim()))
    ) {
      return { error: "Image URL must be empty or an http(s) link." };
    }
    changes.imageUrl = imageUrl.trim();
  }
  if (retailPrice !== undefined) {
    if (!isValidPrice(retailPrice)) {
      return { error: RETAIL_PRICE_MESSAGE };
    }
    changes.retailPrice = retailPrice;
  }
  if (wholesalePrice !== undefined) {
    if (!isValidPrice(wholesalePrice)) {
      return { error: WHOLESALE_PRICE_MESSAGE };
    }
    changes.wholesalePrice = wholesalePrice;
  }
  if (stockQuantity !== undefined) {
    if (!isValidStock(stockQuantity)) {
      return { error: STOCK_MESSAGE };
    }
    changes.stockQuantity = stockQuantity;
  }
  if (categoryId !== undefined) {
    if (!isValidId(categoryId)) {
      return { error: "Please select a category." };
    }
    changes.categoryId = categoryId;
  }
  if (isActive !== undefined) {
    if (typeof isActive !== "boolean") {
      return { error: "Active status must be true or false." };
    }
    changes.isActive = isActive;
  }
  if (isFeatured !== undefined) {
    if (typeof isFeatured !== "boolean") {
      return { error: "Featured must be true or false." };
    }
    changes.isFeatured = isFeatured;
  }

  return { changes };
}

// A new product needs every field
export function isCompleteProduct(
  changes: ProductChanges,
): changes is ProductInput {
  return (
    changes.name !== undefined &&
    changes.description !== undefined &&
    changes.imageUrl !== undefined &&
    changes.retailPrice !== undefined &&
    changes.wholesalePrice !== undefined &&
    changes.stockQuantity !== undefined &&
    changes.categoryId !== undefined &&
    changes.isActive !== undefined
  );
}

// Firestore returns a Timestamp object. The browser needs a text date.
function toIsoString(value: unknown) {
  return value instanceof Timestamp ? value.toDate().toISOString() : "";
}

// Combines a product document with its dealer price document
export function toProduct(
  id: string,
  data: DocumentData,
  priceData: DocumentData | undefined,
): Product {
  return {
    id,
    name: String(data.name ?? ""),
    description: String(data.description ?? ""),
    imageUrl: String(data.imageUrl ?? ""),
    retailPrice: Number(data.retailPrice ?? 0),
    wholesalePrice:
      typeof priceData?.wholesalePrice === "number"
        ? priceData.wholesalePrice
        : null,
    stockQuantity: Number(data.stockQuantity ?? 0),
    categoryId: String(data.categoryId ?? ""),
    isActive: data.isActive === true,
    isFeatured: data.isFeatured === true,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}
