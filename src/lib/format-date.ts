// Turns an ISO date such as "2026-12-01T10:00:00.000Z" into "01 Dec 2026".
// The date is shown in the viewer's own time zone.
export function formatDate(isoText: string) {
  const date = new Date(isoText);

  // Missing or invalid dates show a dash
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
