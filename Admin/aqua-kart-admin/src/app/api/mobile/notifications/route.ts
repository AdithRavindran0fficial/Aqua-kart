import { handleInboxList } from "@/lib/inbox-api";

// The signed-in customer's or dealer's notifications, newest first
export function GET(request: Request) {
  return handleInboxList(request);
}
