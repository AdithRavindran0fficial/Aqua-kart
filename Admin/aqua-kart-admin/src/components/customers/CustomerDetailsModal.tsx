import Modal from "@/components/Modal";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { secondaryButtonClass } from "@/components/products/styles";
import { formatDate } from "@/lib/format-date";
import type { Customer } from "@/types/customer";

export default function CustomerDetailsModal({
  customer,
  isRefreshing,
  errorMessage,
  onClose,
}: {
  customer: Customer;
  // True while the latest details are being fetched
  isRefreshing: boolean;
  errorMessage: string;
  onClose: () => void;
}) {
  const details = [
    { label: "Full name", value: customer.name || "—" },
    { label: "Email", value: customer.email || "—" },
    { label: "Phone number", value: customer.phone || "—" },
    { label: "Registration date", value: formatDate(customer.createdAt) },
  ];

  return (
    <Modal title="Customer Details" onClose={onClose}>
      <dl className="divide-y divide-slate-100 text-sm">
        {details.map((detail) => (
          <div key={detail.label} className="flex justify-between gap-4 py-3">
            <dt className="text-slate-600">{detail.label}</dt>
            <dd className="text-right font-medium break-all">{detail.value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-slate-600">Account status</dt>
          <dd>
            <StatusBadge
              status={customer.isBlocked ? "Blocked" : "Active"}
            />
          </dd>
        </div>
      </dl>

      {isRefreshing && (
        <p role="status" className="mt-3 text-xs text-slate-500">
          Getting the latest details...
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      <div className="mt-4 flex justify-end">
        <button type="button" onClick={onClose} className={secondaryButtonClass}>
          Close
        </button>
      </div>
    </Modal>
  );
}
