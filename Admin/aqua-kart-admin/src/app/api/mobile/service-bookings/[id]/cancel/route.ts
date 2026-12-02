import { handleCancelBooking } from "@/lib/service-booking-api";

// The [id] folder name becomes params.id (a Promise in Next.js 16)
interface RouteContext {
  params: Promise<{ id: string }>;
}

// Cancel your own booking while it is still pending or confirmed
export async function POST(request: Request, { params }: RouteContext) {
  const { id } = await params;

  return handleCancelBooking(request, id);
}
