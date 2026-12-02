import Icon from "@/components/dashboard/Icon";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { formatDate } from "@/lib/format-date";
import { inputClass } from "@/components/products/styles";
import {
  buyerRoleLabels,
  getNextOrderStatuses,
  getStatusLabel,
  orderStatusLabels,
  paymentStatusLabels,
} from "@/lib/order-rules";
import { formatPrice } from "@/lib/order-utils";
import type { Order } from "@/types/order";

const headings = [
  "Order ID",
  "Customer / Dealer",
  "Buyer Type",
  "Order Date",
  "Total Amount",
  "Payment",
  "Order Status",
  "Change Status",
  "Actions",
];

export default function OrderTable({
  orders,
  onView,
  onChangeStatus,
}: {
  orders: Order[];
  onView: (order: Order) => void;
  // Called when the admin picks a new order status in a row
  onChangeStatus: (order: Order, status: string) => void;
}) {
  return (
    // The table scrolls sideways on small screens
    <div className="overflow-x-auto">
      <table className="w-full min-w-4xl text-left text-sm">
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
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-sky-50/50">
              <td className="max-w-36 px-3 py-3.5 font-medium break-all text-sky-800">
                {order.orderNumber || order.id}
              </td>
              <td className="px-3 py-3.5">
                <p>{order.buyer.name || "Unknown buyer"}</p>
                <p className="text-xs break-all text-slate-500">
                  {order.buyer.email || "—"}
                </p>
              </td>
              <td className="px-3 py-3.5 text-slate-600">
                {buyerRoleLabels[order.buyerRole]}
              </td>
              <td className="px-3 py-3.5 whitespace-nowrap text-slate-600">
                {formatDate(order.createdAt)}
              </td>
              <td className="px-3 py-3.5 font-medium whitespace-nowrap">
                {order.totalAmount === null
                  ? "—"
                  : formatPrice(order.totalAmount)}
              </td>
              <td className="px-3 py-3.5">
                <StatusBadge
                  status={paymentStatusLabels[order.paymentStatus]}
                />
              </td>
              <td className="px-3 py-3.5">
                <StatusBadge status={orderStatusLabels[order.orderStatus]} />
              </td>
              <td className="px-3 py-3.5">
                {getNextOrderStatuses(order).length === 0 ? (
                  <span className="text-xs text-slate-500">Final</span>
                ) : (
                  // Always shows the placeholder. Picking a status opens a confirmation first.
                  <select
                    aria-label={`Change status of order ${order.orderNumber || order.id}`}
                    value=""
                    onChange={(event) =>
                      onChangeStatus(order, event.target.value)
                    }
                    className={`${inputClass} w-36 py-1.5`}
                  >
                    <option value="">Change to...</option>
                    {getNextOrderStatuses(order).map((status) => (
                      <option key={status} value={status}>
                        {getStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                )}
              </td>
              <td className="px-3 py-3.5">
                <button
                  type="button"
                  onClick={() => onView(order)}
                  aria-label={`View order ${order.id}`}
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
