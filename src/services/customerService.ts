// Browser-side functions that call the customer API
import { checkResponse } from "@/services/categoryService";
import type { Customer } from "@/types/customer";

const API_URL = "/api/customers";

function customerUrl(id: string) {
  return `${API_URL}/${encodeURIComponent(id)}`;
}

// checkResponse throws an ApiError, and opens the login page on 401

export async function getCustomers(): Promise<Customer[]> {
  const response = await fetch(API_URL);
  await checkResponse(response, "Failed to fetch customers.");

  return response.json();
}

export async function getCustomerById(id: string): Promise<Customer> {
  const response = await fetch(customerUrl(id));
  await checkResponse(response, "Failed to fetch the customer.");

  return response.json();
}

export async function setCustomerBlocked(
  id: string,
  isBlocked: boolean,
): Promise<Customer> {
  const response = await fetch(customerUrl(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isBlocked }),
  });
  await checkResponse(response, "Failed to update the customer.");

  return response.json();
}
