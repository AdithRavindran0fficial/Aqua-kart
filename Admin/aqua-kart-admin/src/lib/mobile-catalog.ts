// Reads the categories and products that mobile users may see
import "server-only";
import { CATEGORY_COLLECTION, PRODUCT_COLLECTION } from "@/lib/category-store";
import { adminDb } from "@/lib/firebase-admin";
import { DEALER_PRICE_COLLECTION } from "@/lib/product-store";
import { getDocumentsById } from "@/lib/service-store";
import type { MobileCategory, MobileProduct } from "@/types/mobile";

function byName(first: { name: string }, second: { name: string }) {
  return first.name.localeCompare(second.name);
}

export async function getActiveCategories(): Promise<MobileCategory[]> {
  const snapshot = await adminDb
    .collection(CATEGORY_COLLECTION)
    .where("isActive", "==", true)
    .get();

  return snapshot.docs
    .map((document) => ({
      id: document.id,
      name: String(document.data().name ?? ""),
      imageUrl: String(document.data().imageUrl ?? ""),
    }))
    .sort(byName);
}

// Only active products in active categories. Wholesale prices are read only
// when "includeDealerPrices" is true.
export async function getActiveProducts(
  includeDealerPrices: boolean,
): Promise<MobileProduct[]> {
  const [categories, snapshot] = await Promise.all([
    getActiveCategories(),
    adminDb.collection(PRODUCT_COLLECTION).where("isActive", "==", true).get(),
  ]);

  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  const documents = snapshot.docs.filter((document) => {
    const { categoryId, retailPrice } = document.data();

    // A product without a usable price cannot be sold
    return categoryNames.has(categoryId) && retailPrice > 0;
  });

  const prices = includeDealerPrices
    ? await getDocumentsById(
        DEALER_PRICE_COLLECTION,
        documents.map((document) => document.id),
      )
    : new Map<string, FirebaseFirestore.DocumentData>();

  return documents
    .map((document) => {
      const data = document.data();
      const wholesalePrice = prices.get(document.id)?.wholesalePrice;

      // Fields are listed one by one, so nothing private is sent by accident
      const product: MobileProduct = {
        id: document.id,
        name: String(data.name ?? ""),
        description: String(data.description ?? ""),
        imageUrl: String(data.imageUrl ?? ""),
        retailPrice: Number(data.retailPrice),
        inStock: Number(data.stockQuantity ?? 0) > 0,
        isFeatured: data.isFeatured === true,
        categoryId: String(data.categoryId),
        categoryName: categoryNames.get(data.categoryId) ?? "",
      };

      if (typeof wholesalePrice === "number") {
        product.wholesalePrice = wholesalePrice;
      }

      return product;
    })
    .sort(byName);
}
