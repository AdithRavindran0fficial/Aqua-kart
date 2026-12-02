import Icon from "@/components/dashboard/Icon";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { formatServiceDate } from "@/components/services/format";
import { formatDate } from "@/lib/format-date";
import { inputClass } from "@/components/products/styles";
import { getStatusLabel } from "@/lib/order-rules";
import {
  bookingStatusLabels,
  getNextBookingStatuses,
  needsTechnician,
  serviceTypeLabels,
} from "@/lib/service-rules";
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
  "Change Status",
  "Actions",
];

export default function ServiceTable({
  bookings,
  onView,
  onChangeStatus,
}: {
  bookings: ServiceBooking[];
  onView: (booking: ServiceBooking) => void;
  // Called when the admin picks a new status in a row
  onChangeStatus: (booking: ServiceBooking, status: string) => void;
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
                <RowStatusSelect booking={booking} onChange={onChangeStatus} />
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

// The statuses an admin can pick right in the row. "Assigned" and "In progress"
// need a technician, so they appear only after one was assigned in the details popup.
function RowStatusSelect({
  booking,
  onChange,
}: {
  booking: ServiceBooking;
  onChange: (booking: ServiceBooking, status: string) => void;
}) {
  const options = getNextBookingStatuses(booking.status).filter(
    (status) => booking.assignedTechnician || !needsTechnician(status),
  );

  if (getNextBookingStatuses(booking.status).length === 0) {
    return <span className="text-xs text-slate-500">Final</span>;
  }

  return (
    <div className="space-y-1">
      {/* Always shows the placeholder. Picking a status opens a confirmation first. */}
      <select
        aria-label={`Change status of booking ${booking.id}`}
        value=""
        onChange={(event) => onChange(booking, event.target.value)}
        className={`${inputClass} w-36 py-1.5`}
      >
        <option value="">Change to...</option>
        {options.map((status) => (
          <option key={status} value={status}>
            {getStatusLabel(status)}
          </option>
        ))}
      </select>
      {!booking.assignedTechnician && booking.status === "confirmed" && (
        <p className="text-xs text-slate-500">Open it to assign a technician.</p>
      )}
    </div>
  );
}
