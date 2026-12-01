import { inputClass } from "@/components/products/styles";
import {
  DELIVERY_STATUSES,
  deliveryStatusLabels,
} from "@/lib/notification-rules";

// An empty value means "no filter"
export interface NotificationFilterValues {
  search: string;
  deliveryStatus: string;
  read: string;
  dateFrom: string;
  dateTo: string;
}

export const emptyNotificationFilters: NotificationFilterValues = {
  search: "",
  deliveryStatus: "",
  read: "",
  dateFrom: "",
  dateTo: "",
};

export default function NotificationFilters({
  values,
  onChange,
}: {
  values: NotificationFilterValues;
  onChange: (values: NotificationFilterValues) => void;
}) {
  // Changes one filter and keeps the others
  function setValue(name: keyof NotificationFilterValues, value: string) {
    onChange({ ...values, [name]: value });
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem_10rem]">
        <input
          type="search"
          aria-label="Search by title, message or recipient"
          placeholder="Search by title, message or recipient"
          value={values.search}
          onChange={(event) => setValue("search", event.target.value)}
          className={inputClass}
        />
        <select
          aria-label="Filter by delivery status"
          value={values.deliveryStatus}
          onChange={(event) => setValue("deliveryStatus", event.target.value)}
          className={inputClass}
        >
          <option value="">Any delivery status</option>
          {DELIVERY_STATUSES.map((status) => (
            <option key={status} value={status}>
              {deliveryStatusLabels[status]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by read status"
          value={values.read}
          onChange={(event) => setValue("read", event.target.value)}
          className={inputClass}
        >
          <option value="">Read and unread</option>
          <option value="read">Read</option>
          <option value="unread">Unread</option>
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
