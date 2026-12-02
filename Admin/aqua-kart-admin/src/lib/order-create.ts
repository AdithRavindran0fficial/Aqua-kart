// Places an order from a user's cart. Everything happens in one Firestore
// transaction: the idempotency check, the stock check, the stock deduction and
// the order itself. Prices come only from the catalog, never from the request.
import "server-only";
import { randomBytes } from "node:crypto";
import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import type { CartRole } from "@/lib/cart-auth";
import { CART_COLLECTION, CART_ITEM_COLLECTION, MAX_ITEM_QUANTITY, removeCartItems } from "@/lib/cart-store";
import { CATEGORY_COLLECTION, PRODUCT_COLLECTION } from "@/lib/category-store";
import { isBlockedValue, USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import {
  buildOrderNumber,
  calculateTotals,
  type CreateOrderInput,
} from "@/lib/order-input";
import {
  ORDER_COLLECTION,
  ORDER_HISTORY_COLLECTION,
  ORDER_ITEM_COLLECTION,
} from "@/lib/order-store";
import { DEALER_PRICE_COLLECTION } from "@/lib/product-store";

export const ORDER_NUMBER_COLLECTION = "orderNumbers";
export const ORDER_REQUEST_COLLECTION = "orderRequests";

const NUMBER_ATTEMPTS = 3;
const ALREADY_EXISTS = 6;

export type CreateOrderResult =
  | { ok: true; orderId: string; orderNumber: string; created: boolean }
  | { ok: false; error: string; status: 400 | 403 | 404 | 409 };

interface Line {
  productId: string;
  name: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  stock: number;
}

function fail(
  error: string,
  status: 400 | 403 | 404 | 409,
): CreateOrderResult {
  return { ok: false, error, status };
}

function toWholeNumber(value: unknown) {
  return Math.max(0, Math.floor(Number(value ?? 0)) || 0);
}

async function placeOnce(
  uid: string,
  role: CartRole,
  input: CreateOrderInput,
  key: string,
  orderNumber: string,
): Promise<CreateOrderResult> {
  const requestRef = adminDb
    .collection(ORDER_REQUEST_COLLECTION)
    .doc(`${uid}_${key}`);
  const userRef = adminDb.collection(USER_COLLECTION).doc(uid);
  const cartRef = adminDb
    .collection(CART_COLLECTION)
    .doc(uid)
    .collection(CART_ITEM_COLLECTION);

  return adminDb.runTransaction(async (transaction) => {
    // ---------- Reads (all reads must come before any write) ----------
    const [request, userSnapshot, cart] = await Promise.all([
      transaction.get(requestRef),
      transaction.get(userRef),
      transaction.get(cartRef),
    ]);

    // The same request was already handled: return that order
    if (request.exists) {
      const saved = request.data() as DocumentData;
      return {
        ok: true,
        orderId: String(saved.orderId),
        orderNumber: String(saved.orderNumber),
        created: false,
      } as CreateOrderResult;
    }

    const user = userSnapshot.data();

    if (!user || user.role !== role) {
      return fail("A customer or dealer account is required.", 403);
    }
    if (isBlockedValue(user.isBlocked)) {
      return fail("Your account has been blocked.", 403);
    }
    if (role === "dealer" && user.dealerStatus !== "approved") {
      return fail("Your dealer account is not approved.", 403);
    }
    if (cart.empty) {
      return fail("Your cart is empty.", 409);
    }

    const entries = cart.docs.map((document) => ({
      productId: document.id,
      quantity: Number(document.data().quantity),
    }));

    if (
      entries.some(
        (entry) =>
          !Number.isInteger(entry.quantity) ||
          entry.quantity < 1 ||
          entry.quantity > MAX_ITEM_QUANTITY,
      )
    ) {
      return fail("Your cart has an invalid quantity.", 409);
    }

    const productRefs = entries.map((entry) =>
      adminDb.collection(PRODUCT_COLLECTION).doc(entry.productId),
    );
    const products = await transaction.getAll(...productRefs);

    const categoryIds = [
      ...new Set(
        products.map((product) => String(product.data()?.categoryId ?? "")),
      ),
    ].filter((id) => id !== "" && !id.includes("/"));
    const categories = categoryIds.length
      ? await transaction.getAll(
          ...categoryIds.map((id) =>
            adminDb.collection(CATEGORY_COLLECTION).doc(id),
          ),
        )
      : [];
    const activeCategories = new Set(
      categories
        .filter((category) => category.data()?.isActive === true)
        .map((category) => category.id),
    );

    const dealerPrices =
      role === "dealer"
        ? await transaction.getAll(
            ...entries.map((entry) =>
              adminDb
                .collection(DEALER_PRICE_COLLECTION)
                .doc(entry.productId),
            ),
          )
        : [];

    // ---------- Validation ----------
    const lines: Line[] = [];

    for (let index = 0; index < entries.length; index += 1) {
      const { productId, quantity } = entries[index];
      const data = products[index].data();
      const price =
        role === "dealer"
          ? Number(dealerPrices[index].data()?.wholesalePrice)
          : Number(data?.retailPrice);

      if (
        !data ||
        data.isActive !== true ||
        !activeCategories.has(String(data.categoryId)) ||
        !Number.isFinite(price) ||
        price <= 0
      ) {
        return fail(
          `${data?.name ?? "A product in your cart"} is no longer available. Please review your cart.`,
          409,
        );
      }

      const stock = toWholeNumber(data.stockQuantity);

      if (quantity > stock) {
        return fail(
          stock === 0
            ? `${data.name} is out of stock.`
            : `Only ${stock} of ${data.name} in stock.`,
          409,
        );
      }

      lines.push({
        productId,
        name: String(data.name ?? ""),
        imageUrl: String(data.imageUrl ?? ""),
        quantity,
        unitPrice: price,
        stock,
      });
    }

    let shippingAddress = input.shippingAddress;

    if (!shippingAddress) {
      const saved = String(user.businessAddress ?? "").trim();

      if (role !== "dealer" || saved === "") {
        return fail("A shipping address is required.", 400);
      }
      shippingAddress = {
        address: saved,
        city: "",
        state: "",
        postalCode: "",
      };
    }

    const totals = calculateTotals(lines);
    const now = Timestamp.now();
    const orderRef = adminDb.collection(ORDER_COLLECTION).doc();
    const numberRef = adminDb
      .collection(ORDER_NUMBER_COLLECTION)
      .doc(orderNumber);

    // ---------- Writes ----------
    // "create" fails if the order number is taken, which makes the caller retry
    transaction.create(numberRef, { orderId: orderRef.id, createdAt: now });

    lines.forEach((line) => {
      transaction.update(
        adminDb.collection(PRODUCT_COLLECTION).doc(line.productId),
        { stockQuantity: line.stock - line.quantity, updatedAt: now },
      );
    });

    transaction.create(orderRef, {
      userId: uid,
      buyerRole: role,
      orderNumber,
      buyerName: String(user.name ?? ""),
      buyerEmail: String(user.email ?? ""),
      buyerPhone: String(user.phone ?? ""),
      shippingAddress,
      orderStatus: "pending",
      paymentStatus: "pending",
      paymentMethod: input.paymentMethod,
      paymentReference: "",
      subtotal: totals.subtotal,
      totalAmount: totals.totalAmount,
      // Stock is taken now and given back at most once, if the order is cancelled
      stockDeducted: true,
      stockRestored: false,
      createdAt: now,
      updatedAt: now,
    });

    lines.forEach((line, index) => {
      transaction.create(orderRef.collection(ORDER_ITEM_COLLECTION).doc(), {
        productId: line.productId,
        productName: line.name,
        productImage: line.imageUrl,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        lineTotal: totals.lineTotals[index],
        createdAt: now,
      });
    });

    transaction.create(orderRef.collection(ORDER_HISTORY_COLLECTION).doc(), {
      field: "orderStatus",
      from: "",
      to: "pending",
      changedBy: uid,
      changedAt: now,
    });

    transaction.create(requestRef, {
      userId: uid,
      orderId: orderRef.id,
      orderNumber,
      createdAt: now,
    });

    return {
      ok: true,
      orderId: orderRef.id,
      orderNumber,
      created: true,
      // Used after the commit to empty the cart
      productIds: entries.map((entry) => entry.productId),
    } as CreateOrderResult;
  });
}

export async function createOrder(
  uid: string,
  role: CartRole,
  input: CreateOrderInput,
  key: string,
): Promise<CreateOrderResult> {
  for (let attempt = 1; attempt <= NUMBER_ATTEMPTS; attempt += 1) {
    const orderNumber = buildOrderNumber(new Date(), randomBytes(6));

    try {
      const result = await placeOnce(uid, role, input, key, orderNumber);

      // The cart is emptied only after the order is saved
      if (result.ok && result.created) {
        const { productIds } = result as unknown as { productIds: string[] };

        await removeCartItems(uid, productIds).catch((error) => {
          console.error("Could not clear the cart after an order:", error);
        });
      }

      return result;
    } catch (error) {
      // An order number collision. Try again with a new number.
      if ((error as { code?: number }).code === ALREADY_EXISTS) {
        continue;
      }
      throw error;
    }
  }

  return fail("Could not place the order. Please try again.", 409);
}
