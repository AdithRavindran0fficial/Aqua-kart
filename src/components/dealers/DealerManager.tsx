"use client";

import { useEffect, useState } from "react";
import DealerConfirmDialog from "@/components/dealers/DealerConfirmDialog";
import DealerDetailsModal from "@/components/dealers/DealerDetailsModal";
import DealerTable from "@/components/dealers/DealerTable";
import {
  inputClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import { ApiError } from "@/services/categoryService";
import {
  getDealerById,
  getDealers,
  updateDealer,
} from "@/services/dealerService";
import type { Dealer, DealerAction } from "@/types/dealer";

interface PendingAction {
  dealer: Dealer;
  action: DealerAction;
}

// Holds the dealer list and decides which popup is open
export default function DealerManager() {
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [account, setAccount] = useState("All");

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // False until the list has been fetched successfully at least once
  const [hasLoaded, setHasLoaded] = useState(false);
  // Message shown when a dealer no longer exists
  const [notice, setNotice] = useState("");

  const [dealerToView, setDealerToView] = useState<Dealer | null>(null);
  const [isRefreshingDetails, setIsRefreshingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const searchText = search.trim().toLowerCase();

  const filteredDealers = dealers.filter((dealer) => {
    const matchesSearch = [
      dealer.name,
      dealer.businessName,
      dealer.email,
    ].some((text) => text.toLowerCase().includes(searchText));
    const matchesStatus = status === "All" || dealer.dealerStatus === status;
    const matchesAccount =
      account === "All" || dealer.isBlocked === (account === "Blocked");

    return matchesSearch && matchesStatus && matchesAccount;
  });

  function showDealers(data: Dealer[]) {
    // Newest first. ISO dates sort correctly as text.
    data.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    setDealers(data);
    setHasLoaded(true);
    setLoadError("");
    setIsLoading(false);
  }

  function showLoadError(error: unknown) {
    setLoadError(
      error instanceof Error ? error.message : "Failed to fetch dealers.",
    );
    setIsLoading(false);
  }

  // Load the list once, when the page opens
  useEffect(() => {
    getDealers().then(showDealers).catch(showLoadError);
  }, []);

  // Used after a change and by the "Try again" button
  async function refreshDealers() {
    setIsLoading(true);

    // Errors are shown on the page, so this function does not throw
    try {
      showDealers(await getDealers());
    } catch (error) {
      showLoadError(error);
    }
  }

  function clearFilters() {
    setSearch("");
    setStatus("All");
    setAccount("All");
  }

  // The API answered 404: remove the old row and fetch the latest list
  async function handleMissingDealer(missing: Dealer) {
    setDealerToView(null);
    setPendingAction(null);
    setDealers((current) =>
      current.filter((dealer) => dealer.id !== missing.id),
    );
    setNotice(
      `The dealer "${missing.name || missing.email}" no longer exists.`,
    );
    await refreshDealers();
  }

  // Opens the popup at once, then fetches the latest details
  async function openDetails(dealer: Dealer) {
    setNotice("");
    setDetailsError("");
    setIsRefreshingDetails(true);
    setDealerToView(dealer);

    try {
      const latest = await getDealerById(dealer.id);

      setDealers((current) =>
        current.map((item) => (item.id === latest.id ? latest : item)),
      );
      // Ignore the answer if the admin has closed or changed the popup
      setDealerToView((current) =>
        current?.id === latest.id ? latest : current,
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await handleMissingDealer(dealer);
      } else {
        setDetailsError("Could not get the latest details.");
      }
    } finally {
      setIsRefreshingDetails(false);
    }
  }

  function openConfirmDialog(dealer: Dealer, action: DealerAction) {
    setNotice("");
    setPendingAction({ dealer, action });
  }

  async function handleConfirm(rejectionReason?: string) {
    if (!pendingAction) {
      return;
    }

    const { dealer, action } = pendingAction;

    try {
      await updateDealer(dealer.id, action, rejectionReason);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await handleMissingDealer(dealer);
        return;
      }
      // 409 means the dealer was changed elsewhere, so get the latest list
      if (error instanceof ApiError && error.status === 409) {
        refreshDealers();
      }
      // The popup stays open and shows the error
      throw error;
    }

    setPendingAction(null);
    await refreshDealers();
  }

  return (
    <>
      <section
        aria-busy={isLoading}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="space-y-4 p-5">
          <h2 className="text-lg font-semibold">
            All Dealers
            {hasLoaded && ` (${filteredDealers.length})`}
          </h2>

          <div className="grid gap-3 sm:grid-cols-[1fr_11rem_11rem]">
            <input
              type="search"
              aria-label="Search dealers by name, business name or email"
              placeholder="Search by name, business or email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={inputClass}
            />
            <select
              aria-label="Filter by dealer status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className={inputClass}
            >
              <option value="All">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              aria-label="Filter by account status"
              value={account}
              onChange={(event) => setAccount(event.target.value)}
              className={inputClass}
            >
              <option value="All">All accounts</option>
              <option value="Active">Active</option>
              <option value="Blocked">Blocked</option>
            </select>
          </div>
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
            Loading dealers...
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
              onClick={refreshDealers}
              className={`${secondaryButtonClass} bg-white`}
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state: there are no dealers at all */}
        {hasLoaded && !isLoading && !loadError && dealers.length === 0 && (
          <div className="space-y-1 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No dealers yet</p>
            <p className="text-sm text-slate-500">
              Dealers appear here after they register.
            </p>
          </div>
        )}

        {filteredDealers.length > 0 && (
          // The old list cannot be changed while a new one is loading
          <fieldset disabled={isLoading} className="min-w-0">
            <DealerTable
              dealers={filteredDealers}
              onView={openDetails}
              onAction={openConfirmDialog}
            />
          </fieldset>
        )}

        {/* Empty state: the search or filters match nothing */}
        {dealers.length > 0 && filteredDealers.length === 0 && (
          <div className="space-y-3 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No dealers found</p>
            <p className="text-sm text-slate-500">
              Try a different search or filter.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className={secondaryButtonClass}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      {dealerToView && (
        <DealerDetailsModal
          dealer={dealerToView}
          isRefreshing={isRefreshingDetails}
          errorMessage={detailsError}
          onClose={() => setDealerToView(null)}
        />
      )}

      {pendingAction && (
        <DealerConfirmDialog
          dealer={pendingAction.dealer}
          action={pendingAction.action}
          onConfirm={handleConfirm}
          onClose={() => setPendingAction(null)}
        />
      )}
    </>
  );
}
