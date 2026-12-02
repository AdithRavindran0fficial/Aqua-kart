import { handleCreate, handleList } from "@/lib/order-api";

// Place an order from the signed-in customer's cart
export function POST(request: Request) {
  return handleCreate(request, "customer");
}

// The signed-in customer's own orders
export function GET(request: Request) {
  return handleList(request, "customer");
}
