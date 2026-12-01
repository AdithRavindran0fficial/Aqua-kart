import { inputClass } from "@/components/products/styles";
import {
  BOOKING_STATUSES,
  bookingStatusLabels,
  SERVICE_TYPES,
  serviceTypeLabels,
} from "@/lib/service-rules";

// An empty value means "no filter"
export interface ServiceFilterValues {
  search: string;
  status: string;
  serviceType: string;
  dateFrom: string;
  dateTo: string;
}

export const emptyServiceFilters: ServiceFilterValues = {
  search: "",
  status: "",
  serviceType: "",
  dateFrom: "",
  dateTo: "",
};

export default function ServiceFilters({
  values,
  onChange,
}: {
  values: ServiceFilterValues;
  onChange: (values: ServiceFilterValues) => void;
}) {
  // Changes one filter and keeps the others
  function setValue(name: keyof ServiceFilterValues, value: string) {
    onChange({ ...values, [name]: value });
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_11rem_12rem]">
        <input
          type="search"
          aria-label="Search by booking ID, customer, phone or product"
          placeholder="Search by ID, customer, phone or product"
          value={values.search}
          onChange={(event) => setValue("search", event.target.value)}
          className={inputClass}
        />
        <select
          aria-label="Filter by service status"
          value={values.status}
          onChange={(event) => setValue("status", event.target.value)}
          className={inputClass}
        >
          <option value="">All statuses</option>
          {BOOKING_STATUSES.map((status) => (
            <option key={status} value={status}>
              {bookingStatusLabels[status]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by service type"
          value={values.serviceType}
          onChange={(event) => setValue("serviceType", event.target.value)}
          className={inputClass}
        >
          <option value="">All service types</option>
          {SERVICE_TYPES.map((type) => (
            <option key={type} value={type}>
              {serviceTypeLabels[type]}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-1.5 text-sm font-medium">
          Preferred service date
        </legend>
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
      </fieldset>
    </div>
  );
}
