// Service booking rules, used by both the admin screen and the API
import type { BookingStatus, ServiceType } from "@/types/service";

export const BOOKING_STATUSES: BookingStatus[] = [
  "pending",
  "confirmed",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
];

export const SERVICE_TYPES: ServiceType[] = [
  "installation",
  "maintenance",
  "repair",
  "other",
];

export const TECHNICIAN_NAME_LIMIT = 100;
export const TECHNICIAN_PHONE_LIMIT = 20;
export const ADMIN_NOTES_LIMIT = 2000;

// Which statuses can follow each one. Change this list to change the rules.
const NEXT_STATUSES: { [status: string]: BookingStatus[] } = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["assigned", "cancelled"],
  assigned: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
  // Completed and cancelled bookings are finished
  completed: [],
  cancelled: [],
};

export function getNextBookingStatuses(status: string) {
  return NEXT_STATUSES[status] ?? [];
}

// A booking in one of these statuses must have a technician
export function needsTechnician(status: string) {
  return status === "assigned" || status === "in_progress";
}

// The technician cannot be changed once a booking is finished
export function canChangeTechnician(status: string) {
  return getNextBookingStatuses(status).length > 0;
}

// Text shown on screen
export const bookingStatusLabels = {
  pending: "Pending",
  confirmed: "Confirmed",
  assigned: "Assigned",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  unknown: "Unknown",
};

export const serviceTypeLabels = {
  installation: "Installation",
  maintenance: "Maintenance",
  repair: "Repair",
  other: "Other",
  unknown: "Unknown",
};
