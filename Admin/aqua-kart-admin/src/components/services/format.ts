import { formatDate } from "@/lib/format-date";

// A preferred date saved as other text, such as "next Monday", is shown as it is
export function formatServiceDate(value: string) {
  const formatted = formatDate(value);
  return formatted === "—" && value ? value : formatted;
}
