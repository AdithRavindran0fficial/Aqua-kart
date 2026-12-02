import Modal from "@/components/Modal";
import StatusBadge from "@/components/dashboard/StatusBadge";
import OrderItemsTable from "@/components/orders/OrderItemsTable";
import StatusControl from "@/components/orders/StatusControl";
import { secondaryButtonClass } from "@/components/products/styles";
import { formatDate } from "@/lib/format-date";
import {
  buyerRoleLabels,
  getNextOrderStatuses,
  getNextPaymentStatuses,
  getStatusLabel,
  orderStatusLabels,
  paymentStatusLabels,
} from "@/lib/order-rules";
import type { Order, OrderDetails, StatusField } from "@/types/order";

interface OrderDetailsModalProps {
  order: Order;
  // null until the full details have arrived
  details: OrderDetails | null;
  errorMessage: string;
  onRetry: () => void;
  onUpdate: (field: StatusField, status: string) => void;
  onClose: () => void;
}

function formatDateTime(isoText: string) {
  const date = new Date(isoText);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB");
}

export default function OrderDetailsModal({
  order,
  details,
  errorMessage,
  onRetry,
  onUpdate,
  onClose,
}: OrderDetailsModalProps) {
  // Show the newest information we have
  const current = details ?? order;
  const address = current.shippingAddress;

  return (
    <Modal title="Order Details" onClose={onClose}>
      <div className="space-y-5 text-sm">
        <section>
          <h3 className="mb-1 font-semibold">Order information</h3>
          {current.orderNumber && (
            <p className="font-semibold">Order number: {current.orderNumber}</p>
          )}
          <p className="break-all">Order ID: {current.id}</p>
          <p className="text-slate-600">
            Ordered on {formatDate(current.createdAt)}
          </p>
          <p className="text-slate-600">
            Payment method: {current.paymentMethod || "—"}
          </p>
          {current.paymentReference && (
            <p className="break-all text-slate-600">
              Payment reference: {current.paymentReference}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-4">
            <p className="flex items-center gap-1.5">
              Order
              <StatusBadge status={orderStatusLabels[current.orderStatus]} />
            </p>
            <p className="flex items-center gap-1.5">
              Payment
              <StatusBadge
                status={paymentStatusLabels[current.paymentStatus]}
              />
            </p>
          </div>
          {current.cancellation && (
            <p className="mt-2 text-red-700">
              Cancelled by {current.cancellation.cancelledBy}
              {current.cancellation.cancelledAt &&
                ` on ${formatDate(current.cancellation.cancelledAt)}`}
              {current.cancellation.reason &&
                `: ${current.cancellation.reason}`}
            </p>
          )}
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <section>
            <h3 className="mb-1 font-semibold">
              {buyerRoleLabels[current.buyerRole]} information
            </h3>
            <p>{current.buyer.name || "—"}</p>
            <p className="break-all text-slate-600">
              {current.buyer.email || "—"}
            </p>
            <p className="text-slate-600">{current.buyer.phone || "—"}</p>
            {!current.buyer.profileFound && (
              <p className="mt-1 text-xs text-amber-800">
                This user profile no longer exists.
              </p>
            )}
          </section>
          <section>
            <h3 className="mb-1 font-semibold">Shipping information</h3>
            <dl className="text-slate-600">
              {[
                ["Address", address.address],
                ["City", address.city],
                ["State", address.state],
                ["Postal code", address.postalCode],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="inline">{label}: </dt>
                  <dd className="inline break-words text-slate-900">
                    {value || "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {!details && !errorMessage && (
          <p role="status" className="text-slate-600">
            Loading items...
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
            <section>
              <h3 className="mb-2 font-semibold">Order items</h3>
              <OrderItemsTable order={details} />
            </section>

            <StatusControl
              id="order-status"
              label="Update order status"
              options={getNextOrderStatuses(details)}
              onUpdate={(status) => onUpdate("orderStatus", status)}
            />
            <StatusControl
              id="payment-status"
              label="Update payment status"
              options={getNextPaymentStatuses(details)}
              onUpdate={(status) => onUpdate("paymentStatus", status)}
            />

            <section>
              <h3 className="mb-1 font-semibold">Status history</h3>
              {details.history.length === 0 ? (
                <p className="text-slate-500">No changes recorded yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {details.history.map((change) => (
                    <li key={change.id} className="py-2">
                      {change.field === "orderStatus" ? "Order" : "Payment"}:{" "}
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
