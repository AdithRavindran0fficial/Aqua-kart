import { inputClass } from "@/components/products/styles";
import {
  ORDER_STATUSES,
  orderStatusLabels,
  PAYMENT_STATUSES,
  paymentStatusLabels,
} from "@/lib/order-rules";

// An empty value means "no filter"
export interface OrderFilterValues {
  search: string;
  orderStatus: string;
  paymentStatus: string;
  buyerRole: string;
  dateFrom: string;
  dateTo: string;
}

export const emptyFilters: OrderFilterValues = {
  search: "",
  orderStatus: "",
  paymentStatus: "",
  buyerRole: "",
  dateFrom: "",
  dateTo: "",
};

export default function OrderFilters({
  values,
  onChange,
}: {
  values: OrderFilterValues;
  onChange: (values: OrderFilterValues) => void;
}) {
  // Changes one filter and keeps the others
  function setValue(name: keyof OrderFilterValues, value: string) {
    onChange({ ...values, [name]: value });
  }

  return (
    <div className="space-y-3">
      <input
        type="search"
        aria-label="Search orders by order number, name or email"
                  placeholder="Search by order number, name or email"
        value={values.search}
        onChange={(event) => setValue("search", event.target.value)}
        className={inputClass}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <select
          aria-label="Filter by order status"
          value={values.orderStatus}
          onChange={(event) => setValue("orderStatus", event.target.value)}
          className={inputClass}
        >
          <option value="">All order statuses</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {orderStatusLabels[status]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by payment status"
          value={values.paymentStatus}
          onChange={(event) => setValue("paymentStatus", event.target.value)}
          className={inputClass}
        >
          <option value="">All payment statuses</option>
          {PAYMENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {paymentStatusLabels[status]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by buyer type"
          value={values.buyerRole}
          onChange={(event) => setValue("buyerRole", event.target.value)}
          className={inputClass}
        >
          <option value="">All buyer types</option>
          <option value="customer">Customer</option>
          <option value="dealer">Dealer</option>
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span className="w-10 shrink-0">From</span>
          <input
            type="date"
            value={values.dateFrom}
            max={values.dateTo || undefined}
            onChange={(event) => setValue("dateFrom", event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span className="w-10 shrink-0">To</span>
          <input
            type="date"
            value={values.dateTo}
            min={values.dateFrom || undefined}
            onChange={(event) => setValue("dateTo", event.target.value)}
            className={inputClass}
          />
        </label>
      </div>
    </div>
  );
}
