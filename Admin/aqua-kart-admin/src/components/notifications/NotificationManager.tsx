"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/dashboard/Icon";
import StatCard from "@/components/dashboard/StatCard";
import NotificationDetailsModal from "@/components/notifications/NotificationDetailsModal";
import NotificationFilters, {
  emptyNotificationFilters,
  type NotificationFilterValues,
} from "@/components/notifications/NotificationFilters";
import NotificationTable from "@/components/notifications/NotificationTable";
import SendNotificationModal from "@/components/notifications/SendNotificationModal";
import Pagination from "@/components/orders/Pagination";
import {
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import { ApiError } from "@/services/categoryService";
import {
  getNotificationById,
  getNotifications,
} from "@/services/notificationService";
import type { AppNotification, SendResult } from "@/types/notification";

const PAGE_SIZE = 10;

// The date in the viewer's time zone, as YYYY-MM-DD like the date inputs
function toLocalDay(isoText: string) {
  const date = new Date(isoText);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-CA");
}

// Holds the notification list and decides which popup is open
export default function NotificationManager() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [filters, setFilters] = useState<NotificationFilterValues>(
    emptyNotificationFilters,
  );
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // False until the list has been fetched successfully at least once
  const [hasLoaded, setHasLoaded] = useState(false);
  // Message shown when a notification no longer exists
  const [notice, setNotice] = useState("");
  const [sendResult, setSendResult] = useState<SendResult | null>(null);

  const [isSendOpen, setIsSendOpen] = useState(false);
  const [selected, setSelected] = useState<AppNotification | null>(null);
  const [isRefreshingDetails, setIsRefreshingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  // The open notification, so a late answer for another one can be ignored
  const openId = useRef("");

  const searchText = filters.search.trim().toLowerCase();

  const filtered = notifications.filter((item) => {
    const day = toLocalDay(item.createdAt);

    return (
      [item.title, item.body, item.recipient.name, item.recipient.email].some(
        (text) => text.toLowerCase().includes(searchText),
      ) &&
      (filters.deliveryStatus === "" ||
        item.deliveryStatus === filters.deliveryStatus) &&
      (filters.read === "" || item.isRead === (filters.read === "read")) &&
      (filters.dateFrom === "" || day >= filters.dateFrom) &&
      (filters.dateTo === "" || (day !== "" && day <= filters.dateTo))
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // Stay within range if the list becomes shorter
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  // Totals of all notifications, not only the filtered ones
  function countOf(status: string) {
    return notifications.filter((item) => item.deliveryStatus === status)
      .length;
  }

  const cards = [
    {
      title: "Total Notifications",
      value: notifications.length,
      note: "All time",
      icon: "notifications",
    },
    {
      title: "Successfully Sent",
      value: countOf("sent"),
      note: "Accepted by the push service",
      icon: "unblock",
    },
    {
      title: "Failed",
      value: countOf("failed"),
      note: "Not accepted",
      icon: "block",
    },
    {
      title: "Pending",
      value: countOf("pending"),
      note: "No result yet",
      icon: "view",
    },
  ];

  function showNotifications(data: AppNotification[]) {
    setNotifications(data);
    setHasLoaded(true);
    setLoadError("");
    setIsLoading(false);
  }

  function showLoadError(error: unknown) {
    setLoadError(
      error instanceof Error ? error.message : "Failed to fetch notifications.",
    );
    setIsLoading(false);
  }

  // Load the list once, when the page opens
  useEffect(() => {
    getNotifications().then(showNotifications).catch(showLoadError);
  }, []);

  // Used after sending and by the Refresh and "Try again" buttons
  async function refresh() {
    setIsLoading(true);

    // Errors are shown on the page, so this function does not throw
    try {
      showNotifications(await getNotifications());
    } catch (error) {
      showLoadError(error);
    }
  }

  function changeFilters(values: NotificationFilterValues) {
    setFilters(values);
    setPage(1);
  }

  function closeDetails() {
    openId.current = "";
    setSelected(null);
  }

  // Opens the popup at once, then fetches the latest details
  async function openDetails(item: AppNotification) {
    setNotice("");
    setDetailsError("");
    setIsRefreshingDetails(true);
    setSelected(item);
    openId.current = item.id;

    try {
      const latest = await getNotificationById(item.id);

      if (openId.current === item.id) {
        setSelected(latest);
        setIsRefreshingDetails(false);
      }
    } catch (error) {
      if (openId.current !== item.id) {
        return;
      }
      setIsRefreshingDetails(false);

      if (error instanceof ApiError && error.status === 404) {
        closeDetails();
        setNotifications((current) =>
          current.filter((other) => other.id !== item.id),
        );
        setNotice("That notification no longer exists.");
        await refresh();
      } else {
        setDetailsError("Could not get the latest details.");
      }
    }
  }

  function openSendDialog() {
    setNotice("");
    setSendResult(null);
    setIsSendOpen(true);
  }

  async function handleSent(result: SendResult) {
    setIsSendOpen(false);
    setSendResult(result);
    // Show the newest notifications
    changeFilters(emptyNotificationFilters);
    await refresh();
  }

  // Also reload after closing, in case part of a send was saved
  function closeSendDialog() {
    setIsSendOpen(false);
    refresh();
  }

  const hasFailures =
    sendResult !== null &&
    (sendResult.summary.failed > 0 || sendResult.summary.pending > 0);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <StatCard
            key={card.title}
            card={{ ...card, value: hasLoaded ? String(card.value) : "—" }}
          />
        ))}
      </div>

      {sendResult && (
        <p
          role={sendResult.success ? "status" : "alert"}
          className={`rounded-lg border px-4 py-3 text-sm ${
            !sendResult.success
              ? "border-red-200 bg-red-50 text-red-700"
              : hasFailures
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {sendResult.message}
        </p>
      )}

      <section
        aria-busy={isLoading}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              Notifications
              {hasLoaded && ` (${filtered.length})`}
            </h2>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => changeFilters(emptyNotificationFilters)}
                className={secondaryButtonClass}
              >
                Clear filters
              </button>
              <button
                type="button"
                onClick={refresh}
                disabled={isLoading}
                className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={openSendDialog}
                className={primaryButtonClass}
              >
                <Icon name="plus" className="size-4" />
                Send Notification
              </button>
            </div>
          </div>

          <NotificationFilters values={filters} onChange={changeFilters} />
          <p className="text-xs text-slate-500">
            &quot;Sent&quot; means the push service accepted the message. It does
            not confirm that the device showed it.
          </p>
        </div>

        {notice && (
          <p
            role="alert"
            className="border-t border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900"
          >
            {notice}
          </p>
        )}

        {/* Loading state */}
        {isLoading && (
          <div
            role="status"
            className="flex items-center justify-center gap-3 border-t border-slate-200 px-5 py-4 text-sm text-slate-600"
          >
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-sky-200 border-t-sky-700"
            />
            Loading notifications...
          </div>
        )}

        {/* Error state */}
        {loadError && !isLoading && (
          <div
            role="alert"
            className="space-y-3 border-t border-red-200 bg-red-50 px-5 py-6 text-center"
          >
            <p className="text-sm text-red-700">{loadError}</p>
            <button
              type="button"
              onClick={refresh}
              className={`${secondaryButtonClass} bg-white`}
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state: there are no notifications at all */}
        {hasLoaded &&
          !isLoading &&
          !loadError &&
          notifications.length === 0 && (
            <div className="space-y-1 border-t border-slate-200 px-5 py-12 text-center">
              <p className="font-semibold">No notifications yet</p>
              <p className="text-sm text-slate-500">
                Click Send Notification to create your first one.
              </p>
            </div>
          )}

        {pageItems.length > 0 && (
          <fieldset disabled={isLoading} className="min-w-0">
            <NotificationTable
              notifications={pageItems}
              onView={openDetails}
            />
          </fieldset>
        )}

        {totalPages > 1 && (
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onChange={setPage}
          />
        )}

        {/* Empty state: the search or filters match nothing */}
        {notifications.length > 0 && filtered.length === 0 && (
          <div className="space-y-1 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No notifications found</p>
            <p className="text-sm text-slate-500">
              Try a different search or filter.
            </p>
          </div>
        )}
      </section>

      {isSendOpen && (
        <SendNotificationModal onSent={handleSent} onClose={closeSendDialog} />
      )}

      {selected && (
        <NotificationDetailsModal
          notification={selected}
          isRefreshing={isRefreshingDetails}
          errorMessage={detailsError}
          onClose={closeDetails}
        />
      )}
    </>
  );
}
