export type BookingStatus =
  | "pending"
  | "confirmed"
  | "assigned"
  | "in_progress"
  | "completed"
  | "cancelled";

export type ServiceType = "installation" | "maintenance" | "repair" | "other";

export interface Technician {
  name: string;
  // Empty if not given
  phone: string;
}

// A booking as returned by the admin API. Dates are text, or empty.
export interface ServiceBooking {
  id: string;
  userId: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    // False if the user profile no longer exists
    profileFound: boolean;
  };
  productId: string;
  productName: string;
  // False if the product no longer exists
  productFound: boolean;
  serviceType: ServiceType | "unknown";
  description: string;
  address: string;
  // null if the booking has no map location
  latitude: number | null;
  longitude: number | null;
  preferredDate: string;
  createdAt: string;
  updatedAt: string;
  // "unknown" if the saved status is not one we recognise
  status: BookingStatus | "unknown";
  assignedTechnician: Technician | null;
  // Internal notes. Never send these to customers.
  adminNotes: string;
}

// serviceBookings/{bookingId}/statusHistory/{historyId}
export interface BookingStatusChange {
  id: string;
  from: string;
  to: string;
  changedBy: string;
  changedAt: string;
}

export interface ServiceBookingDetails extends ServiceBooking {
  history: BookingStatusChange[];
}

// What an admin may send to change a booking
export interface BookingUpdate {
  status?: BookingStatus;
  // null removes the technician
  assignedTechnician?: Technician | null;
  // Empty text removes the notes
  adminNotes?: string;
}
