// Unit tests for the order input rules. These are plain unit tests: they use no
// database and no Firebase. Run with: npm run test:unit
import assert from "node:assert/strict";
import test from "node:test";
import {
  buildOrderNumber,
  calculateTotals,
  canBuyerCancel,
  readCancelBody,
  readCreateOrderBody,
  readIdempotencyKey,
  readPaging,
  readShippingAddress,
} from "../src/lib/order-input.ts";

const address = {
  address: "12 Lake Road",
  city: "Kochi",
  state: "Kerala",
  postalCode: "682001",
};

test("idempotency key accepts 8-64 letters, digits and dashes only", () => {
  assert.equal(readIdempotencyKey("abc-12345"), "abc-12345");
  assert.equal(readIdempotencyKey("short"), null);
  assert.equal(readIdempotencyKey(null), null);
  assert.equal(readIdempotencyKey("has space 123"), null);
  assert.equal(readIdempotencyKey("a".repeat(65)), null);
});

test("shipping address is validated and trimmed", () => {
  assert.deepEqual(readShippingAddress({ ...address, city: " Kochi " }), {
    address,
  });
  assert.ok("error" in readShippingAddress(null));
  assert.ok("error" in readShippingAddress({ ...address, address: "" }));
  assert.ok("error" in readShippingAddress({ ...address, postalCode: "!" }));
});

test("create body rejects client-supplied prices, totals, role and user", () => {
  for (const field of ["unitPrice", "totalAmount", "buyerRole", "userId"]) {
    const result = readCreateOrderBody(
      { shippingAddress: address, [field]: 1 },
      false,
    );
    assert.ok("error" in result, field);
  }
});

test("create body only allows cash on delivery for now", () => {
  assert.ok(
    "error" in
      readCreateOrderBody({ shippingAddress: address, paymentMethod: "card" }, false),
  );
  const ok = readCreateOrderBody({ shippingAddress: address }, false);
  assert.ok("input" in ok && ok.input.paymentMethod === "cod");
});

test("only dealers may omit the address", () => {
  assert.ok("error" in readCreateOrderBody({}, false));
  const dealer = readCreateOrderBody({}, true);
  assert.ok("input" in dealer && dealer.input.shippingAddress === null);
});

test("cancel body accepts an optional short reason only", () => {
  assert.deepEqual(readCancelBody(null), { reason: "" });
  assert.deepEqual(readCancelBody({ reason: " changed my mind " }), {
    reason: "changed my mind",
  });
  assert.ok("error" in readCancelBody({ reason: "x".repeat(201) }));
  assert.ok("error" in readCancelBody({ status: "delivered" }));
});

test("totals are calculated from unit price and quantity, rounded", () => {
  const totals = calculateTotals([
    { unitPrice: 10.1, quantity: 3 },
    { unitPrice: 0.1, quantity: 3 },
  ]);
  assert.deepEqual(totals.lineTotals, [30.3, 0.3]);
  assert.equal(totals.subtotal, 30.6);
  assert.equal(totals.totalAmount, 30.6);
});

test("order number has the expected format", () => {
  const number = buildOrderNumber(
    new Date("2026-01-15T10:00:00Z"),
    new Uint8Array([0, 1, 2, 3, 4, 5]),
  );
  assert.match(number, /^AK-20260115-[A-Z2-9]{6}$/);
});

test("buyers can cancel only pending or confirmed unpaid orders", () => {
  assert.equal(canBuyerCancel("pending", "pending"), true);
  assert.equal(canBuyerCancel("confirmed", "failed"), true);
  assert.equal(canBuyerCancel("pending", "paid"), false);
  assert.equal(canBuyerCancel("processing", "pending"), false);
  assert.equal(canBuyerCancel("shipped", "pending"), false);
  assert.equal(canBuyerCancel("delivered", "pending"), false);
  assert.equal(canBuyerCancel("cancelled", "pending"), false);
});

test("paging has sensible limits", () => {
  assert.deepEqual(readPaging(new URLSearchParams()), { page: 1, limit: 20 });
  assert.ok("error" in readPaging(new URLSearchParams("page=0")));
  assert.ok("error" in readPaging(new URLSearchParams("limit=500")));
});
