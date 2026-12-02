import { handleGet } from "@/lib/order-api";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteContext) {
  return handleGet(request, "customer", (await params).id);
}
