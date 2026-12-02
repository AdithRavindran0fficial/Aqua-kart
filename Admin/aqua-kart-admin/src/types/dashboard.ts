export interface SummaryCard {
  title: string;
  value: string;
  note: string;
  icon: string;
}

export interface RecentOrder {
  id: string;
  // What the admin sees as the order ID
  label: string;
  customerName: string;
  // For example "Purifier +2 more"
  itemsText: string;
  // ISO date text
  date: string;
  amount: number;
  // Already in words, such as "Paid" or "Processing"
  paymentStatus: string;
  orderStatus: string;
}

export interface DashboardData {
  cards: SummaryCard[];
  recentOrders: RecentOrder[];
}
