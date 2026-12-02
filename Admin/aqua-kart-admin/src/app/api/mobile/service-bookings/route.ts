import { handleCreateBooking, handleListBookings } from "@/lib/service-booking-api";

// Book a service (installation, maintenance, repair or other)
export function POST(request: Request) {
  return handleCreateBooking(request);
}

// The signed-in user's own bookings, newest first
export function GET(request: Request) {
  return handleListBookings(request);
}
