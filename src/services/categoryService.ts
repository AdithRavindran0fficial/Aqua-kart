// Browser-side functions that call the category API
import type { Category } from "@/types/category";

const API_URL = "/api/categories";

// The fields the admin fills in. The server sets id, createdDate and updatedAt.
export interface CategoryInput {
  name: string;
  imageUrl: string;
  isActive: boolean;
}

// An error that remembers the HTTP status code, such as 404
export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// Throws an ApiError if the request failed
export async function checkResponse(response: Response, defaultMessage: string) {
  if (response.ok) {
    return;
  }

  // 401 means the session has expired, so the admin must sign in again
  if (response.status === 401) {
    window.location.replace("/login");
    throw new ApiError("Your session has expired. Opening login...", 401);
  }

  // Uses the message sent by the API, or the default message if there is none
  const data = await response.json().catch(() => null);
  throw new ApiError(data?.error ?? defaultMessage, response.status);
}

export async function getCategories(): Promise<Category[]> {
  const response = await fetch(API_URL);
  await checkResponse(response, "Failed to fetch categories.");

  return response.json();
}

export async function createCategory(
  category: CategoryInput,
): Promise<Category> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(category),
  });
  await checkResponse(response, "Failed to create the category.");

  return response.json();
}

export async function updateCategory(
  id: string,
  category: CategoryInput,
): Promise<Category> {
  const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(category),
  });
  await checkResponse(response, "Failed to update the category.");

  return response.json();
}

export async function deleteCategory(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  await checkResponse(response, "Failed to delete the category.");
}
