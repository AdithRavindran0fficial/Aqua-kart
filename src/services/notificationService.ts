// Browser-side functions that call the notification API
import { checkResponse } from "@/services/categoryService";
import type {
  AppNotification,
  SendRequest,
  SendResult,
} from "@/types/notification";

const API_URL = "/api/notifications";

// checkResponse throws an ApiError, and opens the login page on 401

export async function getNotifications(): Promise<AppNotification[]> {
  const response = await fetch(API_URL);
  await checkResponse(response, "Failed to fetch notifications.");

  return response.json();
}

export async function getNotificationById(
  id: string,
): Promise<AppNotification> {
  const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`);
  await checkResponse(response, "Failed to fetch the notification.");

  return response.json();
}

export async function sendNotification(
  request: SendRequest,
): Promise<SendResult> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  // 502 with a summary means the request ran, but nothing was accepted
  if (response.status === 502) {
    const data = await response
      .clone()
      .json()
      .catch(() => null);

    if (data?.summary) {
      return { success: false, message: data.error, summary: data.summary };
    }
  }

  await checkResponse(response, "Failed to send the notification.");

  return response.json();
}
