// A signed-in user's shopping cart, as returned by the mobile API.
// Prices are calculated on the server from the current catalog. The app never sends them.
export type CartIssue = "" | "unavailable" | "out_of_stock" | "insufficient_stock";

export interface CartLine {
  productId: string;
  name: string;
  imageUrl: string;
  quantity: number;
  // Retail price for customers, wholesale price for approved dealers. 0 if unavailable.
  unitPrice: number;
  lineTotal: number;
  // Units that can be bought right now
  availableQuantity: number;
  // Empty when the line can be ordered as it is
  issue: CartIssue;
}

export interface Cart {
  items: CartLine[];
  // Total quantity of all lines
  itemCount: number;
  // Sum of the lines that can be ordered
  totalAmount: number;
  // True when every line can be ordered, and the cart is not empty
  canCheckout: boolean;
}
