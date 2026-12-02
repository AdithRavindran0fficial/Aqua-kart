import Modal from "@/components/Modal";
import StatusBadge from "@/components/dashboard/StatusBadge";
import StatusControl from "@/components/orders/StatusControl";
import { secondaryButtonClass } from "@/components/products/styles";
import { formatServiceDate } from "@/components/services/format";
import NotesForm from "@/components/services/NotesForm";
import TechnicianForm from "@/components/services/TechnicianForm";
import { formatDate } from "@/lib/format-date";
import { getStatusLabel } from "@/lib/order-rules";
import {
  bookingStatusLabels,
  canChangeTechnician,
  getNextBookingStatuses,
  needsTechnician,
  serviceTypeLabels,
} from "@/lib/service-rules";
import type {
  ServiceBooking,
  ServiceBookingDetails,
  Technician,
} from "@/types/service";

interface ServiceDetailsModalProps {
  booking: ServiceBooking;
  // null until the full details have arrived
  details: ServiceBookingDetails | null;
  errorMessage: string;
  onRetry: () => void;
  onChangeStatus: (status: string) => void;
  onSaveTechnician: (technician: Technician) => Promise<void>;
  onRemoveTechnician: () => void;
  onSaveNotes: (notes: string) => Promise<void>;
  onClose: () => void;
}

function formatDateTime(isoText: string) {
  const date = new Date(isoText);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB");
}

export default function ServiceDetailsModal({
  booking,
  details,
  errorMessage,
  onRetry,
  onChangeStatus,
  onSaveTechnician,
  onRemoveTechnician,
  onSaveNotes,
  onClose,
}: ServiceDetailsModalProps) {
  // Show the newest information we have
  const current = details ?? booking;
  const { customer, assignedTechnician } = current;
  // 0 is a valid coordinate, so we check for null
  const hasLocation = current.latitude !== null && current.longitude !== null;
  // "Assigned" and "In progress" need a technician first
  const statusOptions = getNextBookingStatuses(current.status).filter(
    (status) => assignedTechnician || !needsTechnician(status),
  );

  return (
    <Modal title="Booking Details" onClose={onClose}>
      <div className="space-y-5 text-sm">
        <section>
          <h3 className="mb-1 font-semibold">Service information</h3>
          <p className="break-all">Booking ID: {current.id}</p>
          <p className="text-slate-600">
            Service type: {serviceTypeLabels[current.serviceType]}
          </p>
          <p className="text-slate-600">
            Preferred date: {formatServiceDate(current.preferredDate)}
          </p>
          <p className="text-slate-600">
            Booked on: {formatDate(current.createdAt)}
          </p>
          <p className="mt-2 flex items-center gap-1.5">
            Current status
            <StatusBadge status={bookingStatusLabels[current.status]} />
          </p>
          <p className="mt-2 rounded-lg bg-slate-50 p-3 break-words whitespace-pre-line text-slate-700">
            {current.description || "No description."}
          </p>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <section>
            <h3 className="mb-1 font-semibold">Customer information</h3>
            <p>{customer.name || "—"}</p>
            <p className="break-all text-slate-600">{customer.email || "—"}</p>
            <p className="text-slate-600">{customer.phone || "—"}</p>
            {!customer.profileFound && (
              <p className="mt-1 text-xs text-amber-800">
                This customer profile no longer exists.
              </p>
            )}
          </section>
          <section>
            <h3 className="mb-1 font-semibold">Product information</h3>
            <p>{current.productName || "—"}</p>
            <p className="break-all text-slate-600">
              ID: {current.productId || "—"}
            </p>
            {!current.productFound && (
              <p className="mt-1 text-xs text-amber-800">
                This product no longer exists.
              </p>
            )}
          </section>
        </div>

        <section>
          <h3 className="mb-1 font-semibold">Location information</h3>
          <p className="break-words text-slate-600">{current.address || "—"}</p>
          <p className="mt-1 text-slate-600">
            {hasLocation
              ? `Latitude: ${current.latitude}, Longitude: ${current.longitude}`
              : "Latitude and longitude not available."}
          </p>
        </section>

        {!details && !errorMessage && (
          <p role="status" className="text-slate-600">
            Loading booking...
          </p>
        )}

        {errorMessage && (
          <div role="alert" className="space-y-2 text-red-700">
            <p>{errorMessage}</p>
            <button
              type="button"
              onClick={onRetry}
              className={`${secondaryButtonClass} text-slate-900`}
            >
              Try again
            </button>
          </div>
        )}

        {details && (
          <>
            <div className="space-y-1">
              <StatusControl
                id="booking-status"
                label="Update booking status"
                options={statusOptions}
                onUpdate={onChangeStatus}
              />
              {!assignedTechnician &&
                details.status !== "pending" &&
                statusOptions.length <
                  getNextBookingStatuses(details.status).length && (
                  <p className="text-xs text-slate-500">
                    Assign a technician to move this booking forward.
                  </p>
                )}
            </div>

            {canChangeTechnician(details.status) ? (
              // The key resets the boxes after the technician changes
              <TechnicianForm
                key={`${assignedTechnician?.name}|${assignedTechnician?.phone}`}
                technician={assignedTechnician}
                onSave={onSaveTechnician}
                onRemove={onRemoveTechnician}
              />
            ) : (
              <section>
                <h3 className="font-semibold">Assigned technician</h3>
                <p className="text-slate-600">
                  {assignedTechnician
                    ? `${assignedTechnician.name} ${assignedTechnician.phone}`
                    : "None"}
                </p>
              </section>
            )}

            <NotesForm
              key={details.adminNotes}
              notes={details.adminNotes}
              onSave={onSaveNotes}
            />

            <section>
              <h3 className="mb-1 font-semibold">Status history</h3>
              {details.history.length === 0 ? (
                <p className="text-slate-500">No changes recorded yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {details.history.map((change) => (
                    <li key={change.id} className="py-2">
                      {getStatusLabel(change.from)} →{" "}
                      {getStatusLabel(change.to)}
                      <span className="block text-xs text-slate-500">
                        {formatDateTime(change.changedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={secondaryButtonClass}
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
