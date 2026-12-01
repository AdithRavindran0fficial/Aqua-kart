import Modal from "@/components/Modal";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { secondaryButtonClass } from "@/components/products/styles";
import { deliveryStatusLabels } from "@/lib/notification-rules";
import type { AppNotification } from "@/types/notification";

function formatDateTime(isoText: string) {
  const date = new Date(isoText);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB");
}

export default function NotificationDetailsModal({
  notification,
  isRefreshing,
  errorMessage,
  onClose,
}: {
  notification: AppNotification;
  // True while the latest details are being fetched
  isRefreshing: boolean;
  errorMessage: string;
  onClose: () => void;
}) {
  const { recipient } = notification;

  const details = [
    { label: "Recipient", value: recipient.name },
    { label: "Email", value: recipient.email },
    { label: "Role", value: recipient.role },
    { label: "User ID", value: notification.userId },
    { label: "Created", value: formatDateTime(notification.createdAt) },
    { label: "Sent", value: formatDateTime(notification.sentAt) },
  ];

  return (
    <Modal title="Notification Details" onClose={onClose}>
      <div className="text-sm">
        <h3 className="text-base font-semibold break-words">
          {notification.title}
        </h3>
        {/* whitespace-pre-line keeps the line breaks the admin typed */}
        <p className="mt-2 rounded-lg bg-slate-50 p-3 break-words whitespace-pre-line text-slate-700">
          {notification.body}
        </p>

        {!recipient.found && (
          <p className="mt-2 text-xs text-amber-800">
            This user profile no longer exists.
          </p>
        )}

        <dl className="mt-3 divide-y divide-slate-100">
          {details.map((detail) => (
            <div key={detail.label} className="flex justify-between gap-4 py-2">
              <dt className="shrink-0 text-slate-600">{detail.label}</dt>
              <dd className="min-w-0 text-right font-medium break-all">
                {detail.value || "—"}
              </dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-slate-600">Delivery status</dt>
            <dd>
              <StatusBadge
                status={deliveryStatusLabels[notification.deliveryStatus]}
              />
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-slate-600">Read status</dt>
            <dd>
              <StatusBadge status={notification.isRead ? "Read" : "Unread"} />
            </dd>
          </div>
        </dl>

        {notification.errorMessage && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
            {notification.errorMessage}
          </p>
        )}

        {isRefreshing && (
          <p role="status" className="mt-3 text-xs text-slate-500">
            Getting the latest details...
          </p>
        )}
        {errorMessage && (
          <p role="alert" className="mt-3 text-red-700">
            {errorMessage}
          </p>
        )}

        <div className="mt-4 flex justify-end">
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
