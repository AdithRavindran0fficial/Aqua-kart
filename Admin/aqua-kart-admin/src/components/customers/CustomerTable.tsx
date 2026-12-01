import Icon from "@/components/dashboard/Icon";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { formatDate } from "@/lib/format-date";
import type { Customer } from "@/types/customer";

const headings = [
  "Customer Name",
  "Email",
  "Phone Number",
  "Registration Date",
  "Status",
  "Actions",
];

interface CustomerTableProps {
  customers: Customer[];
  onView: (customer: Customer) => void;
  onToggleBlock: (customer: Customer) => void;
}

export default function CustomerTable({
  customers,
  onView,
  onToggleBlock,
}: CustomerTableProps) {
  return (
    // The table scrolls sideways on small screens
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm whitespace-nowrap">
        <thead className="border-y border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col" className="px-5 py-3 font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {customers.map((customer) => {
            const { isBlocked } = customer;
            const blockLabel = isBlocked ? "Unblock" : "Block";
            const name = customer.name || "Unnamed customer";

            return (
              <tr key={customer.id} className="hover:bg-sky-50/50">
                <td className="px-5 py-3.5 font-medium">{name}</td>
                <td className="px-5 py-3.5 text-slate-600">
                  {customer.email || "—"}
                </td>
                <td className="px-5 py-3.5 text-slate-600">
                  {customer.phone || "—"}
                </td>
                <td className="px-5 py-3.5 text-slate-600">
                  {formatDate(customer.createdAt)}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={isBlocked ? "Blocked" : "Active"} />
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onView(customer)}
                      aria-label={`View ${name}`}
                      title="View"
                      className="cursor-pointer rounded-lg p-2 text-sky-700 hover:bg-sky-100"
                    >
                      <Icon name="view" className="size-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBlock(customer)}
                      aria-label={`${blockLabel} ${name}`}
                      title={blockLabel}
                      className={`cursor-pointer rounded-lg p-2 ${
                        isBlocked
                          ? "text-emerald-700 hover:bg-emerald-50"
                          : "text-red-700 hover:bg-red-50"
                      }`}
                    >
                      <Icon
                        name={isBlocked ? "unblock" : "block"}
                        className="size-5"
                      />
                    </button>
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
