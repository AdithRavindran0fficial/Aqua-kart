export type DealerStatus = "pending" | "approved" | "rejected";

// The things an admin can do to a dealer
export type DealerAction = "approve" | "reject" | "block" | "unblock";

// A dealer as returned by the admin API. Dates are ISO text, or empty.
export interface Dealer {
  id: string;
  name: string;
  email: string;
  phone: string;
  businessName: string;
  businessAddress: string;
  dealerStatus: DealerStatus;
  // Blocking is separate from approval
  isBlocked: boolean;
  createdAt: string;
  updatedAt: string;
  approvedAt: string;
  rejectedAt: string;
  rejectionReason: string;
}
