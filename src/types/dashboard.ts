export interface SummaryCard {
  title: string;
  value: string;
  note: string;
  icon: string;
}

export interface RecentOrder {
  id: string;
  customerName: string;
  productName: string;
  date: string;
  amount: number;
  paymentStatus: "Paid" | "Unpaid";
  orderStatus: "Pending" | "Processing" | "Delivered" | "Cancelled";
}
