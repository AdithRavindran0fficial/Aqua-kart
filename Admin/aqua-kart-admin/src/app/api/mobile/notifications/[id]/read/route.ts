import { handleMarkRead } from "@/lib/inbox-api";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: RouteContext) {
  return handleMarkRead(request, (await params).id);
}
