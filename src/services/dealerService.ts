// Browser-side functions that call the dealer API
import { checkResponse } from "@/services/categoryService";
import type { Dealer, DealerAction } from "@/types/dealer";

const API_URL = "/api/dealers";

function dealerUrl(id: string) {
  return `${API_URL}/${encodeURIComponent(id)}`;
}

// checkResponse throws an ApiError, and opens the login page on 401

export async function getDealers(): Promise<Dealer[]> {
  const response = await fetch(API_URL);
  await checkResponse(response, "Failed to fetch dealers.");

  return response.json();
}

export async function getDealerById(id: string): Promise<Dealer> {
  const response = await fetch(dealerUrl(id));
  await checkResponse(response, "Failed to fetch the dealer.");

  return response.json();
}

export async function updateDealer(
  id: string,
  action: DealerAction,
  rejectionReason?: string,
): Promise<Dealer> {
  const response = await fetch(dealerUrl(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    // An undefined reason is left out of the JSON
    body: JSON.stringify({ action, rejectionReason }),
  });
  await checkResponse(response, "Failed to update the dealer.");

  return response.json();
}
