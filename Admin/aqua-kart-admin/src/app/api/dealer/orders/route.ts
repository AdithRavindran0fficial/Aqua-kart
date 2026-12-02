import { handleCreate, handleList } from "@/lib/order-api";

// Place an order from the signed-in approved dealer's cart
export function POST(request: Request) {
  return handleCreate(request, "dealer");
}

// The signed-in dealer's own orders
export function GET(request: Request) {
  return handleList(request, "dealer");
}
