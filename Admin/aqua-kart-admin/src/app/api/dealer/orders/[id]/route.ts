import { handleGet } from "@/lib/order-api";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteContext) {
  return handleGet(request, "dealer", (await params).id);
}
