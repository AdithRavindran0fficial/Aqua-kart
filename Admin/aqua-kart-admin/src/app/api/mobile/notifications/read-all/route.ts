import { handleMarkAllRead } from "@/lib/inbox-api";

export function POST(request: Request) {
  return handleMarkAllRead(request);
}
