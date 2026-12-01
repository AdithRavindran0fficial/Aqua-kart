import Modal from "@/components/Modal";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { secondaryButtonClass } from "@/components/products/styles";
import { dealerStatusLabels } from "@/components/dealers/labels";
import { formatDate } from "@/lib/format-date";
import type { Dealer } from "@/types/dealer";

export default function DealerDetailsModal({
  dealer,
  isRefreshing,
  errorMessage,
  onClose,
}: {
  dealer: Dealer;
  // True while the latest details are being fetched
  isRefreshing: boolean;
  errorMessage: string;
  onClose: () => void;
}) {
  const details = [
    { label: "Dealer name", value: dealer.name },
    { label: "Business name", value: dealer.businessName },
    { label: "Email", value: dealer.email },
    { label: "Phone number", value: dealer.phone },
    { label: "Business address", value: dealer.businessAddress },
    { label: "Registration date", value: formatDate(dealer.createdAt) },
    { label: "Last updated", value: formatDate(dealer.updatedAt) },
  ];

  // These appear only when they apply to the current status
  if (dealer.dealerStatus === "approved") {
    details.push({
      label: "Approved on",
      value: formatDate(dealer.approvedAt),
    });
  }
  if (dealer.dealerStatus === "rejected") {
    details.push(
      { label: "Rejected on", value: formatDate(dealer.rejectedAt) },
      { label: "Rejection reason", value: dealer.rejectionReason },
    );
  }

  return (
    <Modal title="Dealer Details" onClose={onClose}>
      <dl className="divide-y divide-slate-100 text-sm">
        {details.map((detail) => (
          <div key={detail.label} className="flex justify-between gap-4 py-3">
            <dt className="shrink-0 text-slate-600">{detail.label}</dt>
            <dd className="min-w-0 text-right font-medium break-words">
              {detail.value || "—"}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-slate-600">Dealer status</dt>
          <dd>
            <StatusBadge status={dealerStatusLabels[dealer.dealerStatus]} />
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-slate-600">Account status</dt>
          <dd>
            <StatusBadge status={dealer.isBlocked ? "Blocked" : "Active"} />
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
