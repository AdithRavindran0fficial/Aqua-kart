import StatusBadge from "@/components/dashboard/StatusBadge";
import { formatDate } from "@/lib/format-date";
import type { RecentOrder } from "@/types/dashboard";

const headings = [
  "Order ID",
  "Customer",
  "Items",
  "Date",
  "Amount",
  "Payment",
  "Status",
];

export default function RecentOrdersTable({
  orders,
}: {
  orders: RecentOrder[];
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <h2 className="px-5 py-4 text-lg font-semibold">Recent Orders</h2>

      {/* The table scrolls sideways on small screens */}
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
            {orders.length === 0 && (
              <tr>
                <td colSpan={headings.length} className="px-5 py-8 text-center text-slate-500">
                  No orders yet.
                </td>
              </tr>
            )}
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-sky-50/50">
                <td className="px-5 py-3.5 font-medium text-sky-800">
                  {order.label}
                </td>
                <td className="px-5 py-3.5">{order.customerName}</td>
                <td className="px-5 py-3.5 text-slate-600">
                  {order.itemsText}
                </td>
                <td className="px-5 py-3.5 text-slate-600">{formatDate(order.date)}</td>
                <td className="px-5 py-3.5 font-medium">
                  ₹{order.amount.toLocaleString("en-IN")}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={order.paymentStatus} />
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={order.orderStatus} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
