import { handleCancel } from "@/lib/order-api";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: RouteContext) {
  return handleCancel(request, "customer", (await params).id);
}
