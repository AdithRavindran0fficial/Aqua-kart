// Checks the request body of "book a service" from the mobile app.
// Pure functions only (no database), so they are easy to test.
// Imports are relative and type-only, so the unit test can run this file directly.
import type { ServiceType } from "../types/service";

export const DESCRIPTION_LIMIT = 1000;
export const PRODUCT_NAME_LIMIT = 150;
const FIELD_LIMIT = 200;

export interface BookingAddress {
  address: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface NewBooking {
  serviceType: ServiceType;
  // Empty when the customer did not pick a product from the shop
  productId: string;
  // Free text, used when the product is not in the shop (for example an old purifier)
  productName: string;
  description: string;
  address: BookingAddress;
  // YYYY-MM-DD
  preferredDate: string;
}

function clean(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

// Accepts only real dates written as YYYY-MM-DD
export function isDate(text: string) {
  const date = new Date(`${text}T00:00:00Z`);

  return (
    /^\d{4}-\d{2}-\d{2}$/.test(text) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(text)
  );
}

// "today" (YYYY-MM-DD, UTC) and the allowed service types are passed in, so this
// file needs no other imports and can be tested on its own.
export function readNewBooking(
  body: unknown,
  today: string,
  serviceTypes: ServiceType[],
): { booking: NewBooking } | { error: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { error: "Invalid request body." };
  }

  const map = body as { [key: string]: unknown };
  const serviceType = serviceTypes.find((type) => type === map.serviceType);

  if (!serviceType) {
    return {
      error: `Service type must be one of: ${serviceTypes.join(", ")}.`,
    };
  }

  const description = clean(map.description);

  if (description === "" || description.length > DESCRIPTION_LIMIT) {
    return {
      error: `Describe the problem in up to ${DESCRIPTION_LIMIT} characters.`,
    };
  }

  const productName = clean(map.productName);

  if (productName.length > PRODUCT_NAME_LIMIT) {
    return {
      error: `The product name can have up to ${PRODUCT_NAME_LIMIT} characters.`,
    };
  }

  const preferredDate = clean(map.preferredDate);

  if (!isDate(preferredDate)) {
    return { error: "Choose a preferred date." };
  }
  if (preferredDate < today) {
    return { error: "The preferred date cannot be in the past." };
  }

  const addressMap = map.address;

  if (
    typeof addressMap !== "object" ||
    addressMap === null ||
    Array.isArray(addressMap)
  ) {
    return { error: "A service address is required." };
  }

  const parts = addressMap as { [key: string]: unknown };
  const address = {
    address: clean(parts.address),
    city: clean(parts.city),
    state: clean(parts.state),
    postalCode: clean(parts.postalCode),
  };

  if (
    Object.values(address).some(
      (part) => part === "" || part.length > FIELD_LIMIT,
    )
  ) {
    return { error: "Enter the full service address." };
  }

  return {
    booking: {
      serviceType,
      productId: clean(map.productId),
      productName,
      description,
      address,
      preferredDate,
    },
  };
}

// A customer may cancel until a technician is assigned
export function canCustomerCancelBooking(status: string) {
  return status === "pending" || status === "confirmed";
}
