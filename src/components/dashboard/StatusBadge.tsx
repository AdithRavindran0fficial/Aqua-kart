const statusColors: { [status: string]: string } = {
  Paid: "bg-emerald-50 text-emerald-700",
  Unpaid: "bg-amber-50 text-amber-800",
  Pending: "bg-amber-50 text-amber-800",
  Sent: "bg-emerald-50 text-emerald-700",
  Failed: "bg-red-50 text-red-700",
  Processing: "bg-sky-50 text-sky-800",
  Confirmed: "bg-sky-50 text-sky-800",
  "In Progress": "bg-indigo-50 text-indigo-700",
  Completed: "bg-emerald-50 text-emerald-700",
  Shipped: "bg-indigo-50 text-indigo-700",
  Delivered: "bg-emerald-50 text-emerald-700",
  Cancelled: "bg-red-50 text-red-700",
  Refunded: "bg-slate-100 text-slate-700",
  Unknown: "bg-slate-100 text-slate-600",
  Read: "bg-emerald-50 text-emerald-700",
  Unread: "bg-slate-100 text-slate-600",
  Assigned: "bg-violet-50 text-violet-700",
  "In progress": "bg-indigo-50 text-indigo-700",
  Active: "bg-emerald-50 text-emerald-700",
  Inactive: "bg-slate-100 text-slate-600",
  Blocked: "bg-red-50 text-red-700",
  Approved: "bg-emerald-50 text-emerald-700",
  Rejected: "bg-red-50 text-red-700",
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${statusColors[status]}`}
    >
      {status}
    </span>
  );
}
