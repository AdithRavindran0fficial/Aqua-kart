// Browser-side functions that call the service booking API
import { checkResponse } from "@/services/categoryService";
import type {
  BookingUpdate,
  ServiceBooking,
  ServiceBookingDetails,
} from "@/types/service";

const API_URL = "/api/services";

function bookingUrl(id: string) {
  return `${API_URL}/${encodeURIComponent(id)}`;
}

// checkResponse throws an ApiError, and opens the login page on 401

export async function getBookings(): Promise<ServiceBooking[]> {
  const response = await fetch(API_URL);
  await checkResponse(response, "Failed to fetch service bookings.");

  return response.json();
}

export async function getBookingById(
  id: string,
): Promise<ServiceBookingDetails> {
  const response = await fetch(bookingUrl(id));
  await checkResponse(response, "Failed to fetch the booking.");

  return response.json();
}

export async function updateBooking(
  id: string,
  changes: BookingUpdate,
): Promise<ServiceBooking> {
  const response = await fetch(bookingUrl(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
  await checkResponse(response, "Failed to update the booking.");

  return response.json();
}
