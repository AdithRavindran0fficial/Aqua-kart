// Unit tests for the service booking input rules (no database, no Firebase).
// Run with: npm run test:unit
import assert from "node:assert/strict";
import test from "node:test";
import {
  canCustomerCancelBooking,
  isDate,
  readNewBooking,
} from "../src/lib/service-booking-input.ts";

const types = ["installation", "maintenance", "repair", "other"];
const today = "2026-12-02";
const valid = {
  serviceType: "repair",
  description: "  Water is leaking  ",
  preferredDate: "2026-12-05",
  address: { address: "1 Main St", city: "Kochi", state: "Kerala", postalCode: "682001" },
};

test("accepts a valid booking and trims text", () => {
  const result = readNewBooking(valid, today, types);
  assert.equal(result.booking.description, "Water is leaking");
  assert.equal(result.booking.productId, "");
});

test("rejects bad input", () => {
  assert.ok(readNewBooking(null, today, types).error);
  assert.ok(readNewBooking({ ...valid, serviceType: "x" }, today, types).error);
  assert.ok(readNewBooking({ ...valid, description: "  " }, today, types).error);
  assert.ok(readNewBooking({ ...valid, preferredDate: "2026-12-01" }, today, types).error);
  assert.ok(readNewBooking({ ...valid, preferredDate: "2026-02-31" }, today, types).error);
  assert.ok(readNewBooking({ ...valid, address: { ...valid.address, city: "" } }, today, types).error);
});

test("today is allowed as a date", () => {
  assert.ok(readNewBooking({ ...valid, preferredDate: today }, today, types).booking);
});

test("date and cancel rules", () => {
  assert.equal(isDate("2026-12-02"), true);
  assert.equal(isDate("12/02/2026"), false);
  assert.equal(canCustomerCancelBooking("pending"), true);
  assert.equal(canCustomerCancelBooking("confirmed"), true);
  assert.equal(canCustomerCancelBooking("assigned"), false);
});
