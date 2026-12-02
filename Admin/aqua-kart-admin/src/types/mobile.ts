import type { DealerStatus } from "@/types/dealer";

export type MobileRole = "customer" | "dealer";

// The signed-in user's own profile, as returned to the mobile app
export interface MobileProfile {
  uid: string;
  email: string;
  name: string;
  phone: string;
  role: MobileRole;
  isBlocked: boolean;
  // Only dealers have the fields below. They are empty text for customers.
  businessName: string;
  businessAddress: string;
  dealerStatus: DealerStatus | "";
  rejectionReason: string;
}

// The details a new user types in the mobile app
export interface Registration {
  role: MobileRole;
  name: string;
  phone: string;
  // Dealers only
  businessName: string;
  businessAddress: string;
}

// A category as shown in the mobile app
export interface MobileCategory {
  id: string;
  name: string;
  imageUrl: string;
}

// A product as shown in the mobile app
export interface MobileProduct {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  retailPrice: number;
  // Sent only to approved dealers. Customers never receive this field.
  wholesalePrice?: number;
  inStock: boolean;
  // Chosen to appear on the home page
  isFeatured: boolean;
  categoryId: string;
  categoryName: string;
}
