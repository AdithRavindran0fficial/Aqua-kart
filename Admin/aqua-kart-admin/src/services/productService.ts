// Browser-side functions that call the product API
import { checkResponse } from "@/services/categoryService";
import type { Product, ProductInput } from "@/types/product";

const API_URL = "/api/products";

function productUrl(id: string) {
  return `${API_URL}/${encodeURIComponent(id)}`;
}

// checkResponse throws an ApiError, and opens the login page on 401

export async function getProducts(): Promise<Product[]> {
  const response = await fetch(API_URL);
  await checkResponse(response, "Failed to fetch products.");

  return response.json();
}

export async function getProductById(id: string): Promise<Product> {
  const response = await fetch(productUrl(id));
  await checkResponse(response, "Failed to fetch the product.");

  return response.json();
}

export async function createProduct(product: ProductInput): Promise<Product> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(product),
  });
  await checkResponse(response, "Failed to create the product.");

  return response.json();
}

export async function updateProduct(
  id: string,
  product: ProductInput,
): Promise<Product> {
  const response = await fetch(productUrl(id), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(product),
  });
  await checkResponse(response, "Failed to update the product.");

  return response.json();
}

// The product is deactivated, not removed
export async function deleteProduct(id: string): Promise<void> {
  const response = await fetch(productUrl(id), { method: "DELETE" });
  await checkResponse(response, "Failed to deactivate the product.");
}
