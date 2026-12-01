// Tests for firestore.rules. They run only against the local emulator.
// Run with:  npm run test:rules

import { after, before, beforeEach, describe, it } from "node:test";
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  setLogLevel,
  Timestamp,
  updateDoc,
} from "firebase/firestore";

// Denied requests are expected here, so hide the SDK's warnings
setLogLevel("silent");

const OLD = Timestamp.fromDate(new Date("2026-01-01T00:00:00Z"));

// ---------- Test data ----------

const customer = (extra = {}) => ({
  role: "customer",
  isBlocked: false,
  name: "Customer",
  phone: "1",
  email: "c@example.com",
  createdAt: OLD,
  updatedAt: OLD,
  ...extra,
});
const dealer = (extra = {}) =>
  customer({ role: "dealer", dealerStatus: "approved", ...extra });

const users = {
  cust: customer(),
  other: customer(),
  noFlag: { role: "customer", name: "No flag" },
  blocked: customer({ isBlocked: true }),
  textFlag: customer({ isBlocked: "false" }),
  nullFlag: customer({ isBlocked: null }),
  dealer: dealer(),
  pending: dealer({ dealerStatus: "pending" }),
  rejected: dealer({ dealerStatus: "rejected" }),
  capitalStatus: dealer({ dealerStatus: "Approved" }),
  noStatus: { role: "dealer", isBlocked: false },
  blockedDealer: dealer({ isBlocked: true }),
  admin: { role: "admin", isBlocked: false },
  capitalRole: customer({ role: "Customer" }),
  spacedRole: customer({ role: "customer " }),
  unknownRole: customer({ role: "superuser" }),
  numberRole: customer({ role: 1 }),
  listRole: customer({ role: ["customer"] }),
  nullRole: customer({ role: null }),
  noRole: { isBlocked: false, name: "No role", dealerStatus: "approved" },
};

// Users whose role is not exactly "customer" or "dealer"
const oddRoles = [
  "capitalRole",
  "spacedRole",
  "unknownRole",
  "numberRole",
  "listRole",
  "nullRole",
  "noRole",
];

const order = { customerId: "cust", status: "Pending", paymentStatus: "Unpaid" };
const cartItem = () => ({
  productId: "p1",
  quantity: 2,
  updatedAt: serverTimestamp(),
});
const booking = (uid, extra = {}) => ({
  customerId: uid,
  customerName: "Customer",
  customerPhone: "1",
  productName: "RO Purifier",
  serviceType: "Repair",
  preferredDate: Timestamp.fromDate(new Date("2027-01-01T00:00:00Z")),
  address: "1 Sample Street",
  problemDescription: "Water leak",
  status: "Pending",
  createdAt: serverTimestamp(),
  ...extra,
});

// ---------- Setup ----------

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-aqua-kart", // "demo-" projects never reach real Firebase
    firestore: {
      // RULES_FILE lets you try the tests against another copy of the rules
      rules: readFileSync(process.env.RULES_FILE ?? "firestore.rules", "utf8"),
    },
  });
});

after(async () => {
  await env?.cleanup();
});

// Fresh data before every test
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const seed = (path, data) => setDoc(doc(db, path), data);

    for (const [id, data] of Object.entries(users)) {
      await seed(`users/${id}`, data);
      await seed(`carts/${id}/items/p1`, {
        productId: "p1",
        quantity: 1,
        updatedAt: OLD,
      });
    }
    await seed("products/p1", { isActive: true, retailPrice: 100 });
    await seed("products/p2", { isActive: true, retailPrice: 100 });
    await seed("products/off", { isActive: false });
    await seed("dealerPrices/p1", { wholesalePrice: 80 });
    await seed("orders/o1", order);
    await seed("orders/o1/items/i1", { quantity: 1, unitPrice: 100 });
    await seed("serviceBookings/s1", { customerId: "cust", status: "Pending" });
    await seed("categories/c1", { name: "Filters" });
  });
});

// A database connection signed in as this user, or signed out if uid is null
function as(uid) {
  const context = uid
    ? env.authenticatedContext(uid, { email: `${uid}@example.com` })
    : env.unauthenticatedContext();
  return context.firestore();
}

const read = (uid, path) => getDoc(doc(as(uid), path));
const create = (uid, path, data) => setDoc(doc(as(uid), path), data);
const update = (uid, path, data) => updateDoc(doc(as(uid), path), data);
const remove = (uid, path) => deleteDoc(doc(as(uid), path));
const list = (uid, path) => getDocs(collection(as(uid), path));
const stamped = (data) => ({ ...data, updatedAt: serverTimestamp() });

// Every customer-only action for one user
async function assertNoCustomerAccess(uid) {
  await assertFails(update(uid, `users/${uid}`, stamped({ name: "New" })));
  await assertFails(read(uid, `carts/${uid}/items/p1`));
  await assertFails(create(uid, `carts/${uid}/items/p2`, { ...cartItem(), productId: "p2" }));
  await assertFails(update(uid, `carts/${uid}/items/p1`, cartItem()));
  await assertFails(remove(uid, `carts/${uid}/items/p1`));
  await assertFails(create(uid, "serviceBookings/new", booking(uid)));
}

// ---------- Tests ----------

describe("active customer", () => {
  it("reads own profile", () => assertSucceeds(read("cust", "users/cust")));

  it("changes name and phone", async () => {
    await assertSucceeds(update("cust", "users/cust", stamped({ name: "New" })));
    await assertSucceeds(update("cust", "users/cust", stamped({ phone: "999" })));
  });

  it("adds, reads, changes and removes cart items", async () => {
    await assertSucceeds(create("cust", "carts/cust/items/p2", { ...cartItem(), productId: "p2" }));
    await assertSucceeds(read("cust", "carts/cust/items/p1"));
    await assertSucceeds(list("cust", "carts/cust/items"));
    await assertSucceeds(update("cust", "carts/cust/items/p1", cartItem()));
    await assertSucceeds(remove("cust", "carts/cust/items/p1"));
  });

  it("creates a service booking, with or without location", async () => {
    await assertSucceeds(create("cust", "serviceBookings/a", booking("cust")));
    await assertSucceeds(
      create("cust", "serviceBookings/b", booking("cust", {
        latitude: 12.5,
        longitude: 77.5,
        customerEmail: "cust@example.com",
      })),
    );
  });

  it("is allowed when isBlocked is missing", async () => {
    await assertSucceeds(create("noFlag", "carts/noFlag/items/p1", cartItem()));
    await assertSucceeds(create("noFlag", "serviceBookings/c", booking("noFlag")));
  });
});

describe("blocked customer", () => {
  for (const uid of ["blocked", "textFlag", "nullFlag"]) {
    it(`is denied customer actions (${uid})`, () => assertNoCustomerAccess(uid));
  }

  it("can still read own profile", () =>
    assertSucceeds(read("blocked", "users/blocked")));

  it("cannot unblock itself", async () => {
    await assertFails(update("blocked", "users/blocked", stamped({ isBlocked: false })));
    await assertFails(update("blocked", "users/blocked", stamped({ isBlocked: deleteField() })));
    await assertFails(create("blocked", "users/blocked", customer()));
    await assertFails(remove("blocked", "users/blocked"));
  });

  it("loses access as soon as the server blocks it", async () => {
    await assertSucceeds(update("cust", "carts/cust/items/p1", cartItem()));
    await env.withSecurityRulesDisabled((context) =>
      updateDoc(doc(context.firestore(), "users/cust"), { isBlocked: true }),
    );
    await assertFails(update("cust", "carts/cust/items/p1", cartItem()));
  });
});

describe("protected profile fields", () => {
  const changes = {
    role: "admin",
    isBlocked: true,
    dealerStatus: "approved",
    email: "new@example.com",
    createdAt: Timestamp.now(),
    admin: true,
  };

  for (const [field, value] of Object.entries(changes)) {
    it(`customer cannot change ${field}`, async () => {
      await assertFails(update("cust", "users/cust", stamped({ [field]: value })));
      await assertFails(update("cust", "users/cust", stamped({ name: "New", [field]: value })));
    });
  }

  it("customer cannot remove role or isBlocked", async () => {
    await assertFails(update("cust", "users/cust", stamped({ role: deleteField() })));
    await assertFails(update("cust", "users/cust", stamped({ isBlocked: deleteField() })));
  });

  it("customer cannot replace the whole profile", () =>
    assertFails(create("cust", "users/cust", { name: "New", updatedAt: serverTimestamp() })));

  it("rejects bad names, phones and timestamps", async () => {
    for (const bad of [{ name: "" }, { name: "   " }, { name: "x".repeat(101) }, { name: 5 },
      { name: deleteField() }, { phone: "1".repeat(21) }, { phone: 5 }]) {
      await assertFails(update("cust", "users/cust", stamped(bad)));
    }
    await assertFails(update("cust", "users/cust", { name: "New" }));
    await assertFails(update("cust", "users/cust", { name: "New", updatedAt: OLD }));
  });

  it("cannot read, list or change other profiles", async () => {
    await assertFails(read("cust", "users/other"));
    await assertFails(list("cust", "users"));
    await assertFails(update("cust", "users/other", stamped({ name: "New" })));
  });
});

describe("dealers", () => {
  it("pending dealer cannot approve themselves", async () => {
    await assertFails(update("pending", "users/pending", stamped({ dealerStatus: "approved" })));
    await assertFails(create("pending", "users/pending", dealer()));
    await assertFails(update("pending", "users/pending", stamped({ role: "customer" })));
  });

  it("approved dealer reads a wholesale price", () =>
    assertSucceeds(read("dealer", "dealerPrices/p1")));

  it("approved dealer cannot list or change prices", async () => {
    await assertFails(list("dealer", "dealerPrices"));
    await assertFails(update("dealer", "dealerPrices/p1", { wholesalePrice: 1 }));
    await assertFails(create("dealer", "dealerPrices/p2", { wholesalePrice: 1 }));
    await assertFails(remove("dealer", "dealerPrices/p1"));
  });

  for (const uid of ["pending", "rejected", "capitalStatus", "noStatus", "blockedDealer"]) {
    it(`no wholesale price for ${uid}`, () => assertFails(read(uid, "dealerPrices/p1")));
  }

  it("dealer has no customer cart or booking access", () =>
    assertNoCustomerAccess("dealer"));
});

describe("wholesale prices are hidden", () => {
  for (const uid of ["cust", "noFlag", "blocked", "admin"]) {
    it(`${uid} cannot read, list or write`, async () => {
      await assertFails(read(uid, "dealerPrices/p1"));
      await assertFails(list(uid, "dealerPrices"));
      await assertFails(update(uid, "dealerPrices/p1", { wholesalePrice: 1 }));
    });
  }
});

describe("orders are server only", () => {
  for (const uid of ["cust", "dealer", "admin"]) {
    it(`${uid} cannot read or modify orders`, async () => {
      await assertFails(read(uid, "orders/o1"));
      await assertFails(list(uid, "orders"));
      await assertFails(create(uid, "orders/new", { ...order, customerId: uid }));
      await assertFails(update(uid, "orders/o1", { status: "Delivered" }));
      await assertFails(update(uid, "orders/o1", { paymentStatus: "Paid" }));
      await assertFails(remove(uid, "orders/o1"));
      await assertFails(read(uid, "orders/o1/items/i1"));
      await assertFails(update(uid, "orders/o1/items/i1", { unitPrice: 1 }));
      await assertFails(create(uid, "orders/o1/items/i2", { quantity: 1 }));
    });
  }
});

describe("carts", () => {
  it("cannot touch another user's cart", async () => {
    await assertFails(read("other", "carts/cust/items/p1"));
    await assertFails(list("other", "carts/cust/items"));
    await assertFails(create("other", "carts/cust/items/p2", { ...cartItem(), productId: "p2" }));
    await assertFails(update("other", "carts/cust/items/p1", cartItem()));
    await assertFails(remove("other", "carts/cust/items/p1"));
  });

  it("rejects bad quantities", async () => {
    for (const quantity of [0, -1, 101, 1.5, "2"]) {
      await assertFails(update("cust", "carts/cust/items/p1", { ...cartItem(), quantity }));
    }
    await assertSucceeds(update("cust", "carts/cust/items/p1", { ...cartItem(), quantity: 100 }));
  });

  it("rejects extra fields, wrong IDs, old times and unavailable products", async () => {
    const path = "carts/cust/items/p2";
    const item = () => ({ ...cartItem(), productId: "p2" });
    await assertFails(create("cust", path, { ...item(), price: 1 }));
    await assertFails(create("cust", path, { ...item(), productId: "p1" }));
    await assertFails(create("cust", path, { ...item(), updatedAt: OLD }));
    await assertFails(create("cust", "carts/cust/items/off", { ...cartItem(), productId: "off" }));
    await assertFails(create("cust", "carts/cust/items/none", { ...cartItem(), productId: "none" }));
  });

  it("cannot write the cart parent document", () =>
    assertFails(create("cust", "carts/cust", { total: 0 })));
});

describe("service bookings", () => {
  const deny = (extra, path = "serviceBookings/new") =>
    assertFails(create("cust", path, booking("cust", extra)));

  it("cannot book for another user", () =>
    assertFails(create("cust", "serviceBookings/new", booking("other"))));

  it("must start as Pending with no admin fields", async () => {
    for (const status of ["Confirmed", "In Progress", "Completed", "Cancelled"]) {
      await deny({ status });
    }
    await deny({ assignedTo: "someone" });
    await deny({ createdAt: OLD });
  });

  it("rejects invalid details", async () => {
    await deny({ serviceType: "Free" });
    await deny({ preferredDate: "tomorrow" });
    await deny({ address: "  " });
    await deny({ customerEmail: "someone@example.com" });
    await deny({ latitude: 10 });
    await deny({ latitude: 91, longitude: 0 });
    await deny({ latitude: 0, longitude: 181 });
    const missing = booking("cust");
    delete missing.address;
    await assertFails(create("cust", "serviceBookings/new", missing));
  });

  it("cannot read, change, overwrite or delete a booking", async () => {
    await assertFails(read("cust", "serviceBookings/s1"));
    await assertFails(list("cust", "serviceBookings"));
    await assertFails(update("cust", "serviceBookings/s1", { status: "Completed" }));
    await deny({}, "serviceBookings/s1");
    await assertFails(remove("cust", "serviceBookings/s1"));
  });
});

describe("signed out", () => {
  const paths = ["users/cust", "carts/cust/items/p1", "orders/o1", "serviceBookings/s1",
    "dealerPrices/p1", "products/p1", "categories/c1"];

  for (const path of paths) {
    it(`cannot read, change or delete ${path}`, async () => {
      await assertFails(read(null, path));
      await assertFails(update(null, path, { changed: true }));
      await assertFails(remove(null, path));
    });
  }

  it("cannot create anything", async () => {
    await assertFails(create(null, "users/new", customer()));
    await assertFails(create(null, "carts/cust/items/p2", { ...cartItem(), productId: "p2" }));
    await assertFails(create(null, "serviceBookings/new", booking("cust")));
    await assertFails(create(null, "orders/new", order));
  });
});

describe("missing user document", () => {
  it("is denied customer actions", () => assertNoCustomerAccess("ghost"));

  it("is denied wholesale prices and orders", async () => {
    await assertFails(read("ghost", "dealerPrices/p1"));
    await assertFails(read("ghost", "orders/o1"));
  });

  it("cannot create its own profile", () =>
    assertFails(create("ghost", "users/ghost", customer())));

  it("may ask for its own profile, which does not exist", () =>
    assertSucceeds(read("ghost", "users/ghost")));
});

describe("unexpected role values", () => {
  for (const uid of oddRoles) {
    it(`${uid} gets no customer or dealer access`, async () => {
      await assertNoCustomerAccess(uid);
      await assertFails(read(uid, "dealerPrices/p1"));
    });
  }
});

describe("everything else is closed", () => {
  const paths = ["products/p1", "categories/c1", "notifications/n1", "locks/categoryNames",
    "anything/x", "users /cust"];

  for (const path of paths) {
    it(`signed-in users cannot use ${path}`, async () => {
      for (const uid of ["cust", "dealer", "admin"]) {
        await assertFails(read(uid, path));
        await assertFails(create(uid, path, { value: 1 }));
      }
    });
  }
});
