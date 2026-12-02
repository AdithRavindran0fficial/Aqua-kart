// The fields an admin fills in
export interface ProductInput {
  name: string;
  description: string;
  imageUrl: string;
  retailPrice: number;
  // Saved in dealerPrices/{productId}, not in the product document
  wholesalePrice: number;
  stockQuantity: number;
  categoryId: string;
  isActive: boolean;
  // Optional: new products are not featured unless the admin ticks it
  isFeatured?: boolean;
}

// A product as returned by the admin API. Never send this to customers,
// because it includes the dealer price.
export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  retailPrice: number;
  // null if no dealer price has been saved for this product
  wholesalePrice: number | null;
  stockQuantity: number;
  categoryId: string;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}
