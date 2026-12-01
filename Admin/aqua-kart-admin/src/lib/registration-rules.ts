// Checks the details sent by the mobile app when a user registers
import type { Registration } from "@/types/mobile";

const NAME_LIMIT = 100;
const BUSINESS_NAME_LIMIT = 150;
const ADDRESS_LIMIT = 500;
// 7 to 20 characters: digits, spaces, +, - and brackets
const PHONE_PATTERN = /^[0-9+\-() ]{7,20}$/;

const CUSTOMER_FIELDS = ["role", "name", "phone"];
const DEALER_FIELDS = [...CUSTOMER_FIELDS, "businessName", "businessAddress"];

type Result = { data: Registration } | { error: string };

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function validateRegistration(body: unknown): Result {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Invalid request body." };
  }

  const input = body as Record<string, unknown>;
  const { role } = input;

  // "admin" or any other role is never accepted
  if (role !== "customer" && role !== "dealer") {
    return { error: "role must be customer or dealer." };
  }

  // Fields such as isBlocked or dealerStatus can only be set by the server
  const allowed = role === "dealer" ? DEALER_FIELDS : CUSTOMER_FIELDS;

  if (Object.keys(input).some((key) => !allowed.includes(key))) {
    return { error: "The request contains fields that are not allowed." };
  }

  const data: Registration = {
    role,
    name: cleanText(input.name),
    phone: cleanText(input.phone),
    businessName: cleanText(input.businessName),
    businessAddress: cleanText(input.businessAddress),
  };

  if (!data.name || data.name.length > NAME_LIMIT) {
    return { error: `Enter your name (up to ${NAME_LIMIT} characters).` };
  }
  if (!PHONE_PATTERN.test(data.phone)) {
    return { error: "Enter a valid phone number." };
  }

  if (role === "dealer") {
    if (!data.businessName || data.businessName.length > BUSINESS_NAME_LIMIT) {
      return {
        error: `Enter your business name (up to ${BUSINESS_NAME_LIMIT} characters).`,
      };
    }
    if (!data.businessAddress || data.businessAddress.length > ADDRESS_LIMIT) {
      return {
        error: `Enter your business address (up to ${ADDRESS_LIMIT} characters).`,
      };
    }
  }

  return { data };
}
