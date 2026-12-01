// Price rules, used by both the product form and the API
export const RETAIL_PRICE_MESSAGE = "Retail price must be greater than 0.";
export const WHOLESALE_PRICE_MESSAGE = "Wholesale price must be greater than 0.";
export const PRICE_ORDER_MESSAGE =
  "Wholesale price must be lower than the retail price.";
export const STOCK_MESSAGE = "Stock quantity must be a whole number, 0 or more.";

export function isValidPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function isValidStock(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
