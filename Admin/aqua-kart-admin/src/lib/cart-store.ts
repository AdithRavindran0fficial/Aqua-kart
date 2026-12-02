// Reads and changes carts/{userId}/items/{productId}.
// A cart item stores only the product ID and quantity. Names, prices and stock
// are always read from the catalog, so they can never be out of date or forged.
import "server-only";
import { FieldValue, type DocumentData } from "firebase-admin/firestore";
import type { CartRole } from "@/lib/cart-auth";
import { CATEGORY_COLLECTION, PRODUCT_COLLECTION } from "@/lib/category-store";
import { adminDb } from "@/lib/firebase-admin";
import { DEALER_PRICE_COLLECTION, isValidId } from "@/lib/product-store";
import { getDocumentsById } from "@/lib/service-store";
import type { Cart, CartIssue, CartLine } from "@/types/cart";

export const CART_COLLECTION = "carts";
export const CART_ITEM_COLLECTION = "items";
export const MAX_ITEM_QUANTITY = 99;
export const MAX_CART_PRODUCTS = 50;

export function isValidQuantity(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_ITEM_QUANTITY
  );
}

function itemsOf(uid: string) {
  return adminDb
    .collection(CART_COLLECTION)
    .doc(uid)
    .collection(CART_ITEM_COLLECTION);
}

// What a user can buy right now: the product and its category are active, and the
// price is usable. Returns the unit price too (wholesale for dealers).
interface Sellable {
  name: string;
  imageUrl: string;
  unitPrice: number;
  stock: number;
}

async function readSellable(
  productIds: string[],
  role: CartRole,
): Promise<Map<string, Sellable>> {
  const products = await getDocumentsById(PRODUCT_COLLECTION, productIds);
  const categoryIds = [
    ...new Set([...products.values()].map((data) => String(data.categoryId))),
  ];
  const categories = await getDocumentsById(CATEGORY_COLLECTION, categoryIds);
  const prices =
    role === "dealer"
      ? await getDocumentsById(DEALER_PRICE_COLLECTION, productIds)
      : new Map<string, DocumentData>();

  const sellable = new Map<string, Sellable>();

  for (const [id, data] of products) {
    const unitPrice =
      role === "dealer"
        ? Number(prices.get(id)?.wholesalePrice)
        : Number(data.retailPrice);

    if (
      data.isActive !== true ||
      categories.get(String(data.categoryId))?.isActive !== true ||
      !Number.isFinite(unitPrice) ||
      unitPrice <= 0
    ) {
      continue;
    }

    sellable.set(id, {
      name: String(data.name ?? ""),
      imageUrl: String(data.imageUrl ?? ""),
      unitPrice,
      stock: Math.max(0, Math.floor(Number(data.stockQuantity ?? 0)) || 0),
    });
  }

  return sellable;
}

function toIssue(quantity: number, product: Sellable | undefined): CartIssue {
  if (!product) return "unavailable";
  if (product.stock <= 0) return "out_of_stock";
  if (quantity > product.stock) return "insufficient_stock";
  return "";
}

export async function getCart(uid: string, role: CartRole): Promise<Cart> {
  const snapshot = await itemsOf(uid).orderBy("updatedAt").get();
  const entries = snapshot.docs.map((document) => ({
    productId: document.id,
    quantity: Number(document.data().quantity),
  }));
  const sellable = await readSellable(
    entries.map((entry) => entry.productId),
    role,
  );

  const items: CartLine[] = entries.map(({ productId, quantity }) => {
    const product = sellable.get(productId);
    const issue = toIssue(quantity, product);
    const unitPrice = product?.unitPrice ?? 0;

    return {
      productId,
      name: product?.name ?? "",
      imageUrl: product?.imageUrl ?? "",
      quantity,
      unitPrice,
      lineTotal: issue === "" ? unitPrice * quantity : 0,
      availableQuantity: product?.stock ?? 0,
      issue,
    };
  });

  return {
    items,
    itemCount: items.reduce((sum, line) => sum + line.quantity, 0),
    totalAmount: items.reduce((sum, line) => sum + line.lineTotal, 0),
    canCheckout: items.length > 0 && items.every((line) => line.issue === ""),
  };
}

export type SetQuantityResult =
  | { ok: true }
  | { ok: false; error: string; status: 400 | 404 | 409 };

// Saves the quantity of one product. With "mustExist" the item has to be in the cart
// already (used by PATCH). The product has to be sellable and have enough stock.
export async function setCartQuantity(
  uid: string,
  role: CartRole,
  productId: string,
  quantity: number,
  mustExist: boolean,
): Promise<SetQuantityResult> {
  if (!isValidId(productId)) {
    return { ok: false, error: "A valid product is required.", status: 400 };
  }
  if (!isValidQuantity(quantity)) {
    return {
      ok: false,
      error: `Quantity must be a whole number from 1 to ${MAX_ITEM_QUANTITY}.`,
      status: 400,
    };
  }

  const product = (await readSellable([productId], role)).get(productId);

  if (!product) {
    return { ok: false, error: "This product is not available.", status: 404 };
  }
  if (product.stock <= 0) {
    return { ok: false, error: "This product is out of stock.", status: 409 };
  }
  if (quantity > product.stock) {
    return {
      ok: false,
      error: `Only ${product.stock} in stock.`,
      status: 409,
    };
  }

  const itemRef = itemsOf(uid).doc(productId);

  return adminDb.runTransaction(async (transaction): Promise<SetQuantityResult> => {
    const exists = (await transaction.get(itemRef)).exists;

    if (mustExist && !exists) {
      return { ok: false, error: "This item is not in your cart.", status: 404 };
    }
    if (!exists) {
      const count = (await transaction.get(itemsOf(uid).count())).data().count;

      if (count >= MAX_CART_PRODUCTS) {
        return {
          ok: false,
          error: `A cart can hold at most ${MAX_CART_PRODUCTS} different products.`,
          status: 409,
        };
      }
    }

    transaction.set(itemRef, {
      productId,
      quantity,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { ok: true };
  });
}

// Deletes only cart items. Orders and their items are stored elsewhere and are not touched.
export async function removeCartItems(uid: string, productIds: string[]) {
  const ids = [...new Set(productIds)].filter(isValidId);

  // A batch holds up to 500 writes, and a cart is far smaller than that
  const batch = adminDb.batch();
  ids.forEach((id) => batch.delete(itemsOf(uid).doc(id)));
  await batch.commit();
}

export async function clearCart(uid: string) {
  const snapshot = await itemsOf(uid).select().get();
  const batch = adminDb.batch();
  snapshot.docs.forEach((document) => batch.delete(document.ref));
  await batch.commit();
}
