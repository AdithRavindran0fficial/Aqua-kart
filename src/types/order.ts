export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

// The two statuses an admin can change
export type StatusField = "orderStatus" | "paymentStatus";

export interface ShippingAddress {
  address: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface Buyer {
  name: string;
  email: string;
  phone: string;
  // False if the user profile no longer exists
  profileFound: boolean;
}

// An order as returned by the admin API. Dates are ISO text, or empty.
export interface Order {
  id: string;
  userId: string;
  buyerRole: "customer" | "dealer" | "unknown";
  buyer: Buyer;
  shippingAddress: ShippingAddress;
  // "unknown" if the saved value is not one we recognise
  orderStatus: OrderStatus | "unknown";
  paymentStatus: PaymentStatus | "unknown";
  paymentMethod: string;
  paymentReference: string;
  // null if the order has no saved total
  totalAmount: number | null;
  createdAt: string;
  updatedAt: string;
}

// orders/{orderId}/items/{itemId}. Name and prices are saved with the order,
// so later product changes do not alter old orders.
export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

// orders/{orderId}/statusHistory/{historyId}
export interface StatusChange {
  id: string;
  field: StatusField;
  from: string;
  to: string;
  changedBy: string;
  changedAt: string;
}

export interface OrderDetails extends Order {
  items: OrderItem[];
  // The sum of the line totals
  subtotal: number;
  history: StatusChange[];
}

// What an admin may send to change an order
export interface OrderUpdate {
  orderStatus?: OrderStatus;
  paymentStatus?: PaymentStatus;
}
