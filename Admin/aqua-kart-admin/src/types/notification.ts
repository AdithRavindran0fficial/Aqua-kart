// "Sent" means the push service accepted the message. It does not prove that
// the device showed it.
export type DeliveryStatus = "pending" | "sent" | "failed";

export type TargetType =
  | "customer"
  | "dealer"
  | "all_customers"
  | "all_approved_dealers";

// A notification as returned by the admin API. Dates are ISO text.
// (Called AppNotification because browsers already have a "Notification" type.)
export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  deliveryStatus: DeliveryStatus;
  isRead: boolean;
  createdAt: string;
  // Empty if it was not sent
  sentAt: string;
  // A safe explanation for admins. Empty if there was no error.
  errorMessage: string;
  recipient: {
    name: string;
    email: string;
    role: string;
    // False if the user profile no longer exists
    found: boolean;
  };
}

export interface SendRequest {
  targetType: TargetType;
  // Only for "customer" and "dealer"
  userId?: string;
  title: string;
  body: string;
  // The same ID sent again does not create the notifications a second time
  requestId?: string;
}

// How many recipients ended in each state
export interface SendSummary {
  total: number;
  sent: number;
  failed: number;
  // Already processed by an earlier request with the same requestId
  skipped: number;
  // The result could not be saved, so it is unknown
  pending: number;
}

export interface SendResult {
  success: boolean;
  message: string;
  summary: SendSummary;
}
