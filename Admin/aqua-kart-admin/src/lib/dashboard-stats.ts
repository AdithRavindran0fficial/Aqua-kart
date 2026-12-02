// Real numbers for the admin dashboard, read from Firestore.
// Counts use Firestore's count() so no documents are downloaded just to be counted.
import "server-only";
import { CATEGORY_COLLECTION, PRODUCT_COLLECTION } from "@/lib/category-store";
import { CUSTOMER_ROLE, USER_COLLECTION } from "@/lib/customer-store";
import { adminDb } from "@/lib/firebase-admin";
import { orderStatusLabels, paymentStatusLabels } from "@/lib/order-rules";
import {
  getBuyerProfiles,
  ORDER_COLLECTION,
  ORDER_ITEM_COLLECTION,
  toOrder,
} from "@/lib/order-store";
import { SERVICE_COLLECTION } from "@/lib/service-store";
import type { DashboardData, RecentOrder } from "@/types/dashboard";

const RECENT_ORDER_COUNT = 5;

async function countOf(query: FirebaseFirestore.Query) {
  return (await query.count().get()).data().count;
}

function formatRupees(amount: number) {
  return `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

// Revenue counts orders that were paid. Refunded and unpaid orders are not revenue.
async function readRevenue() {
  const snapshot = await adminDb
    .collection(ORDER_COLLECTION)
    .where("paymentStatus", "==", "paid")
    .get();

  return snapshot.docs.reduce((sum, document) => {
    const amount = Number(document.data().totalAmount);
    return Number.isFinite(amount) ? sum + amount : sum;
  }, 0);
}

async function readRecentOrders(): Promise<RecentOrder[]> {
  const snapshot = await adminDb
    .collection(ORDER_COLLECTION)
    .orderBy("createdAt", "desc")
    .limit(RECENT_ORDER_COUNT)
    .get();

  const profiles = await getBuyerProfiles(
    snapshot.docs.map((document) => String(document.data().userId ?? "")),
  );

  return Promise.all(
    snapshot.docs.map(async (document) => {
      const order = toOrder(
        document.id,
        document.data(),
        profiles.get(String(document.data().userId)),
      );
      const items = await document.ref.collection(ORDER_ITEM_COLLECTION).get();
      const first = String(items.docs[0]?.data().productName ?? "");
      const more = items.size - 1;

      return {
        id: order.id,
        label: order.orderNumber || order.id,
        customerName: order.buyer.name || "Unknown buyer",
        itemsText:
          first === "" ? "—" : more > 0 ? `${first} +${more} more` : first,
        date: order.createdAt,
        amount: order.totalAmount ?? 0,
        orderStatus: orderStatusLabels[order.orderStatus],
        paymentStatus: paymentStatusLabels[order.paymentStatus],
      };
    }),
  );
}

export async function getDashboardData(): Promise<DashboardData> {
  const [
    products,
    categories,
    orders,
    customers,
    pendingDealers,
    pendingServices,
    revenue,
    recentOrders,
  ] = await Promise.all([
    countOf(adminDb.collection(PRODUCT_COLLECTION)),
    countOf(adminDb.collection(CATEGORY_COLLECTION)),
    countOf(adminDb.collection(ORDER_COLLECTION)),
    countOf(
      adminDb.collection(USER_COLLECTION).where("role", "==", CUSTOMER_ROLE),
    ),
    countOf(
      adminDb
        .collection(USER_COLLECTION)
        .where("dealerStatus", "==", "pending"),
    ),
    countOf(
      adminDb.collection(SERVICE_COLLECTION).where("status", "==", "pending"),
    ),
    readRevenue(),
    readRecentOrders(),
  ]);

  return {
    cards: [
      {
        title: "Total Products",
        value: products.toLocaleString("en-IN"),
        note: `In ${categories} categories`,
        icon: "products",
      },
      {
        title: "Total Orders",
        value: orders.toLocaleString("en-IN"),
        note: "All time",
        icon: "orders",
      },
      {
        title: "Total Customers",
        value: customers.toLocaleString("en-IN"),
        note: "Registered accounts",
        icon: "customers",
      },
      {
        title: "Pending Dealer Approvals",
        value: pendingDealers.toLocaleString("en-IN"),
        note: "Waiting for review",
        icon: "dealers",
      },
      {
        title: "Pending Service Requests",
        value: pendingServices.toLocaleString("en-IN"),
        note: "Waiting to be handled",
        icon: "services",
      },
      {
        title: "Total Revenue",
        value: formatRupees(revenue),
        note: "Paid orders only",
        icon: "revenue",
      },
    ],
    recentOrders,
  };
}
