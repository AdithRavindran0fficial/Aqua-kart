import Icon from "@/components/dashboard/Icon";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { formatServiceDate } from "@/components/services/format";
import { formatDate } from "@/lib/format-date";
import { bookingStatusLabels, serviceTypeLabels } from "@/lib/service-rules";
import type { ServiceBooking } from "@/types/service";

const headings = [
  "Booking ID",
  "Customer / Phone",
  "Product",
  "Service Type",
  "Preferred Date",
  "Booked On",
  "Status",
  "Technician",
  "Actions",
];

export default function ServiceTable({
  bookings,
  onView,
}: {
  bookings: ServiceBooking[];
  onView: (booking: ServiceBooking) => void;
}) {
  return (
    // The table scrolls sideways on small screens
    <div className="overflow-x-auto">
      <table className="w-full min-w-4xl text-left text-sm">
        <thead className="border-y border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col" className="px-2.5 py-3 font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {bookings.map((booking) => (
            <tr key={booking.id} className="hover:bg-sky-50/50">
              <td className="max-w-28 px-2.5 py-3.5 font-medium break-all text-sky-800">
                {booking.id}
              </td>
              <td className="px-2.5 py-3.5">
                <p>{booking.customer.name || "Unknown customer"}</p>
                <p className="text-xs text-slate-500">
                  {booking.customer.phone || "—"}
                </p>
              </td>
              <td className="px-2.5 py-3.5">{booking.productName || "—"}</td>
              <td className="px-2.5 py-3.5 text-slate-600">
                {serviceTypeLabels[booking.serviceType]}
              </td>
              <td className="px-2.5 py-3.5 text-slate-600">
                {formatServiceDate(booking.preferredDate)}
              </td>
              <td className="px-2.5 py-3.5 text-slate-600">
                {formatDate(booking.createdAt)}
              </td>
              <td className="px-2.5 py-3.5 whitespace-nowrap">
                <StatusBadge status={bookingStatusLabels[booking.status]} />
              </td>
              <td className="px-2.5 py-3.5 text-slate-600">
                {booking.assignedTechnician?.name ?? "—"}
              </td>
              <td className="px-2.5 py-3.5">
                <button
                  type="button"
                  onClick={() => onView(booking)}
                  aria-label={`View booking ${booking.id}`}
                  title="View Details"
                  className="cursor-pointer rounded-lg p-2 text-sky-700 hover:bg-sky-100"
                >
                  <Icon name="view" className="size-5" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
