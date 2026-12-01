// Browser-side functions that call the order API
import { checkResponse } from "@/services/categoryService";
import type { Order, OrderDetails, OrderUpdate } from "@/types/order";

const API_URL = "/api/orders";

function orderUrl(id: string) {
  return `${API_URL}/${encodeURIComponent(id)}`;
}

// checkResponse throws an ApiError, and opens the login page on 401

export async function getOrders(): Promise<Order[]> {
  const response = await fetch(API_URL);
  await checkResponse(response, "Failed to fetch orders.");

  return response.json();
}

export async function getOrderById(id: string): Promise<OrderDetails> {
  const response = await fetch(orderUrl(id));
  await checkResponse(response, "Failed to fetch the order.");

  return response.json();
}

export async function updateOrder(
  id: string,
  changes: OrderUpdate,
): Promise<Order> {
  const response = await fetch(orderUrl(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
  await checkResponse(response, "Failed to update the order.");

  return response.json();
}
