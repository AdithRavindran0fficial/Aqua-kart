"use client";

import { useEffect, useRef, useState } from "react";
import Pagination from "@/components/orders/Pagination";
import { secondaryButtonClass } from "@/components/products/styles";
import BookingConfirmDialog from "@/components/services/BookingConfirmDialog";
import ServiceDetailsModal from "@/components/services/ServiceDetailsModal";
import ServiceFilters, {
  emptyServiceFilters,
  type ServiceFilterValues,
} from "@/components/services/ServiceFilters";
import ServiceTable from "@/components/services/ServiceTable";
import { getStatusLabel } from "@/lib/order-rules";
import { ApiError } from "@/services/categoryService";
import {
  getBookingById,
  getBookings,
  updateBooking,
} from "@/services/serviceBookingService";
import type {
  BookingStatus,
  BookingUpdate,
  ServiceBooking,
  ServiceBookingDetails,
  Technician,
} from "@/types/service";

const PAGE_SIZE = 10;

// A change waiting for the admin to confirm it
interface PendingChange {
  // The booking being changed. It can be a row in the list, with no popup open.
  bookingId: string;
  title: string;
  message: string;
  update: BookingUpdate;
}

// The date in the viewer's time zone, as YYYY-MM-DD like the date inputs
function toLocalDay(isoText: string) {
  const date = new Date(isoText);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-CA");
}

// Holds the booking list and decides which popup is open
export default function ServiceManager() {
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [filters, setFilters] =
    useState<ServiceFilterValues>(emptyServiceFilters);
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // False until the list has been fetched successfully at least once
  const [hasLoaded, setHasLoaded] = useState(false);
  // Message shown when a booking no longer exists
  const [notice, setNotice] = useState("");

  const [selectedBooking, setSelectedBooking] = useState<ServiceBooking | null>(
    null,
  );
  const [details, setDetails] = useState<ServiceBookingDetails | null>(null);
  const [detailsError, setDetailsError] = useState("");
  const [pendingChange, setPendingChange] = useState<PendingChange | null>(null);
  // The open booking, so a late answer for another one can be ignored
  const openBookingId = useRef("");

  const searchText = filters.search.trim().toLowerCase();
  // Spaces are ignored, so "9876543210" matches "98765 43210"
  const searchDigits = searchText.replaceAll(" ", "");

  const filteredBookings = bookings.filter((booking) => {
    const day = toLocalDay(booking.preferredDate);
    const matchesSearch =
      [booking.id, booking.customer.name, booking.productName].some((text) =>
        text.toLowerCase().includes(searchText),
      ) || booking.customer.phone.replaceAll(" ", "").includes(searchDigits);

    return (
      matchesSearch &&
      (filters.status === "" || booking.status === filters.status) &&
      (filters.serviceType === "" ||
        booking.serviceType === filters.serviceType) &&
      (filters.dateFrom === "" || day >= filters.dateFrom) &&
      (filters.dateTo === "" || (day !== "" && day <= filters.dateTo))
    );
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBookings.length / PAGE_SIZE),
  );
  // Stay within range if the list becomes shorter
  const currentPage = Math.min(page, totalPages);
  const pageBookings = filteredBookings.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function showBookings(data: ServiceBooking[]) {
    setBookings(data);
    setHasLoaded(true);
    setLoadError("");
    setIsLoading(false);
  }

  function showLoadError(error: unknown) {
    setLoadError(
      error instanceof Error
        ? error.message
        : "Failed to fetch service bookings.",
    );
    setIsLoading(false);
  }

  // Load the list once, when the page opens
  useEffect(() => {
    getBookings().then(showBookings).catch(showLoadError);
  }, []);

  // Used after a change and by the "Try again" button
  async function refreshBookings() {
    setIsLoading(true);

    // Errors are shown on the page, so this function does not throw
    try {
      showBookings(await getBookings());
    } catch (error) {
      showLoadError(error);
    }
  }

  function changeFilters(values: ServiceFilterValues) {
    setFilters(values);
    setPage(1);
  }

  function closeDetails() {
    openBookingId.current = "";
    setSelectedBooking(null);
    setDetails(null);
    setPendingChange(null);
  }

  // The API answered 404: remove the old row and fetch the latest list
  async function handleMissingBooking(id: string) {
    closeDetails();
    setBookings((current) => current.filter((booking) => booking.id !== id));
    setNotice(`The booking ${id} no longer exists.`);
    await refreshBookings();
  }

  async function loadDetails(id: string) {
    setDetailsError("");

    try {
      const latest = await getBookingById(id);

      if (openBookingId.current === id) {
        setDetails(latest);
      }
    } catch (error) {
      if (openBookingId.current !== id) {
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        await handleMissingBooking(id);
      } else {
        setDetailsError(
          error instanceof Error
            ? error.message
            : "Failed to fetch the booking.",
        );
      }
    }
  }

  function openDetails(booking: ServiceBooking) {
    setNotice("");
    setDetails(null);
    setSelectedBooking(booking);
    openBookingId.current = booking.id;
    loadDetails(booking.id);
  }

  // Saves a change, then shows the latest data. Errors are passed to the caller.
  async function saveChange(update: BookingUpdate, bookingId?: string) {
    const id = bookingId ?? selectedBooking?.id;

    if (!id) {
      return;
    }

    try {
      await updateBooking(id, update);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await handleMissingBooking(id);
        return;
      }
      // 409 means the booking was changed elsewhere, so get the latest data
      if (error instanceof ApiError && error.status === 409) {
        if (openBookingId.current === id) loadDetails(id);
        refreshBookings();
      }
      throw error;
    }

    // The popup is refreshed only if it shows this booking
    await Promise.all([
      openBookingId.current === id ? loadDetails(id) : Promise.resolve(),
      refreshBookings(),
    ]);
  }

  function askToChangeStatus(status: string) {
    if (!details) {
      return;
    }

    askToChangeBookingStatus(details, status);
  }

  // Used by the popup and by the dropdown in a table row
  function askToChangeBookingStatus(booking: ServiceBooking, status: string) {
    if (status === "") {
      return;
    }

    setNotice("");
    setPendingChange({
      bookingId: booking.id,
      title: "Confirm Status Change",
      message: `Change booking ${booking.id} from "${getStatusLabel(booking.status)}" to "${getStatusLabel(status)}"?`,
      update: { status: status as BookingStatus },
    });
  }

  // Assigning a technician to a confirmed booking also marks it as Assigned,
  // so the admin does not have to do it in two steps
  function saveTechnician(technician: Technician) {
    const moveToAssigned = details?.status === "confirmed";

    return saveChange({
      assignedTechnician: technician,
      ...(moveToAssigned && { status: "assigned" as BookingStatus }),
    });
  }

  function askToRemoveTechnician() {
    if (!details) {
      return;
    }

    setPendingChange({
      bookingId: details.id,
      title: "Remove Technician",
      message:
        details.status === "assigned"
          ? "Remove the technician? The booking will go back to Confirmed."
          : "Remove the technician from this booking?",
      update: { assignedTechnician: null },
    });
  }

  async function handleConfirm() {
    if (pendingChange) {
      // If this fails, the popup stays open and shows the error
      await saveChange(pendingChange.update, pendingChange.bookingId);
      setPendingChange(null);
    }
  }

  return (
    <>
      <section
        aria-busy={isLoading}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              All Service Bookings
              {hasLoaded && ` (${filteredBookings.length})`}
            </h2>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => changeFilters(emptyServiceFilters)}
                className={secondaryButtonClass}
              >
                Clear filters
              </button>
              <button
                type="button"
                onClick={refreshBookings}
                disabled={isLoading}
                className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
              >
                Refresh
              </button>
            </div>
          </div>

          <ServiceFilters values={filters} onChange={changeFilters} />
        </div>

        {notice && (
          <p
            role="alert"
            className="border-t border-amber-200 bg-amber-50 px-5 py-3 text-sm break-all text-amber-900"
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
            Loading service bookings...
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
              onClick={refreshBookings}
              className={`${secondaryButtonClass} bg-white`}
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state: there are no bookings at all */}
        {hasLoaded && !isLoading && !loadError && bookings.length === 0 && (
          <div className="space-y-1 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No service bookings yet</p>
            <p className="text-sm text-slate-500">
              Bookings appear here after customers request a service.
            </p>
          </div>
        )}

        {pageBookings.length > 0 && (
          <fieldset disabled={isLoading} className="min-w-0">
            <ServiceTable
              bookings={pageBookings}
              onView={openDetails}
              onChangeStatus={askToChangeBookingStatus}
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
        {bookings.length > 0 && filteredBookings.length === 0 && (
          <div className="space-y-1 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No service bookings found</p>
            <p className="text-sm text-slate-500">
              Try a different search or filter.
            </p>
          </div>
        )}
      </section>

      {selectedBooking && (
        <ServiceDetailsModal
          booking={selectedBooking}
          details={details}
          errorMessage={detailsError}
          onRetry={() => loadDetails(selectedBooking.id)}
          onChangeStatus={askToChangeStatus}
          onSaveTechnician={saveTechnician}
          onRemoveTechnician={askToRemoveTechnician}
          onSaveNotes={(adminNotes) => saveChange({ adminNotes })}
          onClose={closeDetails}
        />
      )}

      {/* Opens on top of the details popup */}
      {pendingChange && (
        <BookingConfirmDialog
          title={pendingChange.title}
          message={pendingChange.message}
          onConfirm={handleConfirm}
          onClose={() => setPendingChange(null)}
        />
      )}
    </>
  );
}
