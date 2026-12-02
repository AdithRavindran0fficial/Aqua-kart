// Pure checks and calculations for placing and cancelling orders.
// Nothing here reads the database, so it is easy to test.
import type { ShippingAddress } from "../types/order";

export const PAYMENT_METHODS = ["cod"];
export const ADDRESS_LIMIT = 300;
export const CITY_LIMIT = 100;
export const REASON_LIMIT = 200;
export const MAX_PAGE_SIZE = 50;
export const DEFAULT_PAGE_SIZE = 20;

const IDEMPOTENCY_PATTERN = /^[A-Za-z0-9-]{8,64}$/;
const POSTAL_PATTERN = /^[A-Za-z0-9 -]{3,10}$/;

function clean(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

// The retry key sent in the Idempotency-Key header
export function readIdempotencyKey(header: string | null) {
  const key = (header ?? "").trim();
  return IDEMPOTENCY_PATTERN.test(key) ? key : null;
}

export function readShippingAddress(
  value: unknown,
): { address: ShippingAddress } | { error: string } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { error: "A shipping address is required." };
  }

  const map = value as { [key: string]: unknown };
  const address = clean(map.address);
  const city = clean(map.city);
  const state = clean(map.state);
  const postalCode = clean(map.postalCode);

  if (address === "" || address.length > ADDRESS_LIMIT) {
    return {
      error: `Enter the street address (up to ${ADDRESS_LIMIT} characters).`,
    };
  }
  if (city === "" || city.length > CITY_LIMIT) {
    return { error: "Enter the city." };
  }
  if (state === "" || state.length > CITY_LIMIT) {
    return { error: "Enter the state." };
  }
  if (!POSTAL_PATTERN.test(postalCode)) {
    return { error: "Enter a valid postal code." };
  }

  return { address: { address, city, state, postalCode } };
}

export interface CreateOrderInput {
  // null means "use the dealer's saved business address"
  shippingAddress: ShippingAddress | null;
  paymentMethod: string;
}

// Only these fields are accepted. Prices, totals, role and user ID never are.
export function readCreateOrderBody(
  body: unknown,
  allowSavedAddress: boolean,
): { input: CreateOrderInput } | { error: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { error: "Invalid request body." };
  }

  const map = body as { [key: string]: unknown };

  if (
    Object.keys(map).some(
      (key) => key !== "shippingAddress" && key !== "paymentMethod",
    )
  ) {
    return { error: "Send only shippingAddress and paymentMethod." };
  }

  const paymentMethod = clean(map.paymentMethod) || "cod";

  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return { error: "Only cash on delivery (cod) is available right now." };
  }

  if (map.shippingAddress === undefined && allowSavedAddress) {
    return { input: { shippingAddress: null, paymentMethod } };
  }

  const address = readShippingAddress(map.shippingAddress);

  if ("error" in address) {
    return address;
  }

  return { input: { shippingAddress: address.address, paymentMethod } };
}

export function readCancelBody(
  body: unknown,
): { reason: string } | { error: string } {
  if (body === null || body === undefined) {
    return { reason: "" };
  }
  if (typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body." };
  }

  const map = body as { [key: string]: unknown };

  if (Object.keys(map).some((key) => key !== "reason")) {
    return { error: "Send only reason." };
  }
  if (map.reason !== undefined && typeof map.reason !== "string") {
    return { error: "Reason must be text." };
  }

  const reason = clean(map.reason);

  if (reason.length > REASON_LIMIT) {
    return { error: `Reason can be up to ${REASON_LIMIT} characters.` };
  }

  return { reason };
}

// Money is rounded to 2 decimals so that totals never drift
export function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export function calculateTotals(
  lines: { unitPrice: number; quantity: number }[],
) {
  const lineTotals = lines.map((line) =>
    roundMoney(line.unitPrice * line.quantity),
  );
  const subtotal = roundMoney(lineTotals.reduce((sum, t) => sum + t, 0));

  // No tax or delivery charge yet, so the total equals the subtotal
  return { lineTotals, subtotal, totalAmount: subtotal };
}

// Example: AK-20260115-7Q4ZKD. "randomBytes" must hold at least 6 bytes.
const NUMBER_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function buildOrderNumber(date: Date, randomBytes: Uint8Array) {
  const day = date.toISOString().slice(0, 10).replaceAll("-", "");
  let suffix = "";

  for (let i = 0; i < 6; i += 1) {
    suffix += NUMBER_LETTERS[randomBytes[i] % NUMBER_LETTERS.length];
  }

  return `AK-${day}-${suffix}`;
}

// Buyers may cancel only before the order is processed, and never after payment
export function canBuyerCancel(orderStatus: string, paymentStatus: string) {
  return (
    (orderStatus === "pending" || orderStatus === "confirmed") &&
    paymentStatus !== "paid"
  );
}

export function readPaging(
  query: URLSearchParams,
): { page: number; limit: number } | { error: string } {
  const page = Number(query.get("page") ?? "1");
  const limit = Number(query.get("limit") ?? String(DEFAULT_PAGE_SIZE));

  if (!Number.isInteger(page) || page < 1) {
    return { error: "page must be a whole number from 1." };
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
    return { error: `limit must be from 1 to ${MAX_PAGE_SIZE}.` };
  }

  return { page, limit };
}
