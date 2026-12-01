import { formatPrice } from "@/lib/order-utils";
import type { OrderDetails } from "@/types/order";

// The ordered products, using the prices saved with the order
export default function OrderItemsTable({ order }: { order: OrderDetails }) {
  // Warn if the saved total does not match the items
  const totalDiffers =
    order.totalAmount !== null &&
    Math.abs(order.totalAmount - order.subtotal) > 0.005;

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                Product
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Qty
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Unit price
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Line total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="px-3 py-2">
                  <p>{item.productName || "—"}</p>
                  <p className="text-xs break-all text-slate-500">
                    ID: {item.productId || "—"}
                  </p>
                </td>
                <td className="px-3 py-2 text-right">{item.quantity}</td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  {formatPrice(item.unitPrice)}
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  {formatPrice(item.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-slate-200 bg-slate-50">
            <tr>
              <th
                scope="row"
                colSpan={3}
                className="px-3 py-2 text-right font-medium"
              >
                Subtotal
              </th>
              <td className="px-3 py-2 text-right whitespace-nowrap">
                {formatPrice(order.subtotal)}
              </td>
            </tr>
            <tr className="font-semibold">
              <th scope="row" colSpan={3} className="px-3 py-2 text-right">
                Total amount
              </th>
              <td className="px-3 py-2 text-right whitespace-nowrap">
                {order.totalAmount === null
                  ? "—"
                  : formatPrice(order.totalAmount)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {order.items.length === 0 && (
        <p className="text-slate-500">This order has no saved items.</p>
      )}
      {totalDiffers && (
        <p className="text-xs text-amber-800">
          The saved total differs from the subtotal. Check for charges or
          discounts, or a data error.
        </p>
      )}
    </div>
  );
}
