import Icon from "@/components/dashboard/Icon";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { formatDate } from "@/lib/format-date";
import { deliveryStatusLabels } from "@/lib/notification-rules";
import type { AppNotification } from "@/types/notification";

const headings = [
  "Title",
  "Message",
  "Recipient",
  "Delivery",
  "Read",
  "Created",
  "Sent",
  "Actions",
];

export default function NotificationTable({
  notifications,
  onView,
}: {
  notifications: AppNotification[];
  onView: (notification: AppNotification) => void;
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
          {notifications.map((item) => (
            <tr key={item.id} className="hover:bg-sky-50/50">
              <td className="px-3 py-3.5 font-medium break-words">
                {item.title}
              </td>
              <td className="px-3 py-3.5 text-slate-600">
                {/* Long messages are cut off after two lines */}
                <p className="line-clamp-2 max-w-56 break-words">{item.body}</p>
              </td>
              <td className="px-3 py-3.5">
                <p>{item.recipient.name || "Unknown user"}</p>
                <p className="text-xs break-all text-slate-500">
                  {item.recipient.email || "—"}
                </p>
              </td>
              <td className="px-3 py-3.5">
                <StatusBadge
                  status={deliveryStatusLabels[item.deliveryStatus]}
                />
              </td>
              <td className="px-3 py-3.5">
                <StatusBadge status={item.isRead ? "Read" : "Unread"} />
              </td>
              <td className="px-3 py-3.5 whitespace-nowrap text-slate-600">
                {formatDate(item.createdAt)}
              </td>
              <td className="px-3 py-3.5 whitespace-nowrap text-slate-600">
                {formatDate(item.sentAt)}
              </td>
              <td className="px-3 py-3.5">
                <button
                  type="button"
                  onClick={() => onView(item)}
                  aria-label={`View ${item.title} for ${item.recipient.name || "Unknown user"}`}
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
