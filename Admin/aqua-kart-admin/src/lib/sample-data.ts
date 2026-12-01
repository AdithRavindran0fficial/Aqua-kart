// Static sample data for the dashboard UI. Replace this with real data later.
import type { RecentOrder, SummaryCard } from "@/types/dashboard";

export const summaryCards: SummaryCard[] = [
  {
    title: "Total Products",
    value: "48",
    note: "Across all categories",
    icon: "products",
  },
  {
    title: "Total Orders",
    value: "1,284",
    note: "All time",
    icon: "orders",
  },
  {
    title: "Total Customers",
    value: "876",
    note: "Registered accounts",
    icon: "customers",
  },
  {
    title: "Pending Dealer Approvals",
    value: "7",
    note: "Waiting for review",
    icon: "dealers",
  },
  {
    title: "Pending Service Requests",
    value: "15",
    note: "Waiting to be handled",
    icon: "services",
  },
  {
    title: "Total Revenue",
    value: "₹24,56,800",
    note: "All time",
    icon: "revenue",
  },
];

export const recentOrders: RecentOrder[] = [
  {
    id: "AK-1048",
    customerName: "Sample Customer 1",
    productName: "RO Water Purifier 8L",
    date: "30 Nov 2026",
    amount: 12499,
    paymentStatus: "Paid",
    orderStatus: "Processing",
  },
  {
    id: "AK-1047",
    customerName: "Sample Customer 2",
    productName: "UV Water Purifier 7L",
    date: "29 Nov 2026",
    amount: 8999,
    paymentStatus: "Unpaid",
    orderStatus: "Pending",
  },
  {
    id: "AK-1046",
    customerName: "Sample Customer 3",
    productName: "Sediment Filter Set",
    date: "28 Nov 2026",
    amount: 1299,
    paymentStatus: "Paid",
    orderStatus: "Delivered",
  },
  {
    id: "AK-1045",
    customerName: "Sample Customer 4",
    productName: "RO + UV Purifier 10L",
    date: "27 Nov 2026",
    amount: 15999,
    paymentStatus: "Paid",
    orderStatus: "Delivered",
  },
  {
    id: "AK-1044",
    customerName: "Sample Customer 5",
    productName: "RO Membrane",
    date: "26 Nov 2026",
    amount: 2199,
    paymentStatus: "Unpaid",
    orderStatus: "Cancelled",
  },
];
