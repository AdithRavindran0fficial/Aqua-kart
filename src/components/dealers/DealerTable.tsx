import Icon from "@/components/dashboard/Icon";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { dealerStatusLabels } from "@/components/dealers/labels";
import { formatDate } from "@/lib/format-date";
import type { Dealer, DealerAction } from "@/types/dealer";

// Related details share a column so the table fits on a desktop screen
const headings = [
  "Dealer / Business",
  "Email / Phone",
  "Registration Date",
  "Dealer Status",
  "Account Status",
  "Actions",
];

interface DealerTableProps {
  dealers: Dealer[];
  onView: (dealer: Dealer) => void;
  onAction: (dealer: Dealer, action: DealerAction) => void;
}

export default function DealerTable({
  dealers,
  onView,
  onAction,
}: DealerTableProps) {
  return (
    // The table scrolls sideways on small screens
    <div className="overflow-x-auto">
      <table className="w-full min-w-3xl text-left text-sm">
        <thead className="border-y border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col" className="px-3 py-3 font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {dealers.map((dealer) => {
            const name = dealer.name || "Unnamed dealer";
            const blockAction = dealer.isBlocked ? "unblock" : "block";
            const blockLabel = dealer.isBlocked ? "Unblock" : "Block";

            return (
              <tr key={dealer.id} className="hover:bg-sky-50/50">
                <td className="px-3 py-3.5">
                  <p className="font-medium">{name}</p>
                  <p className="text-xs text-slate-500">
                    {dealer.businessName || "—"}
                  </p>
                </td>
                <td className="px-3 py-3.5">
                  <p className="break-all">{dealer.email || "—"}</p>
                  <p className="text-xs text-slate-500">
                    {dealer.phone || "—"}
                  </p>
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap text-slate-600">
                  {formatDate(dealer.createdAt)}
                </td>
                <td className="px-3 py-3.5">
                  <StatusBadge
                    status={dealerStatusLabels[dealer.dealerStatus]}
                  />
                </td>
                <td className="px-3 py-3.5">
                  <StatusBadge
                    status={dealer.isBlocked ? "Blocked" : "Active"}
                  />
                </td>
                <td className="px-3 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onView(dealer)}
                      aria-label={`View ${name}`}
                      title="View Details"
                      className="cursor-pointer rounded-lg p-2 text-sky-700 hover:bg-sky-100"
                    >
                      <Icon name="view" className="size-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onAction(dealer, blockAction)}
                      aria-label={`${blockLabel} ${name}`}
                      title={blockLabel}
                      className={`cursor-pointer rounded-lg p-2 ${
                        dealer.isBlocked
                          ? "text-emerald-700 hover:bg-emerald-50"
                          : "text-red-700 hover:bg-red-50"
                      }`}
                    >
                      <Icon name={blockAction} className="size-5" />
                    </button>

                    {dealer.dealerStatus !== "approved" && (
                      <button
                        type="button"
                        onClick={() => onAction(dealer, "approve")}
                        aria-label={`Approve ${name}`}
                        className="cursor-pointer rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        Approve
                      </button>
                    )}
                    {dealer.dealerStatus !== "rejected" && (
                      <button
                        type="button"
                        onClick={() => onAction(dealer, "reject")}
                        aria-label={`Reject ${name}`}
                        className="cursor-pointer rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
