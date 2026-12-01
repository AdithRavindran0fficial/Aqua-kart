"use client";

import { useEffect, useState } from "react";
import BlockCustomerDialog from "@/components/customers/BlockCustomerDialog";
import CustomerDetailsModal from "@/components/customers/CustomerDetailsModal";
import CustomerTable from "@/components/customers/CustomerTable";
import {
  inputClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import { ApiError } from "@/services/categoryService";
import {
  getCustomerById,
  getCustomers,
  setCustomerBlocked,
} from "@/services/customerService";
import type { Customer } from "@/types/customer";

// Holds the customer list and decides which popup is open
export default function CustomerManager() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // False until the list has been fetched successfully at least once
  const [hasLoaded, setHasLoaded] = useState(false);
  // Message shown when a customer no longer exists
  const [notice, setNotice] = useState("");

  const [customerToView, setCustomerToView] = useState<Customer | null>(null);
  const [isRefreshingDetails, setIsRefreshingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [customerToToggle, setCustomerToToggle] = useState<Customer | null>(
    null,
  );

  const searchText = search.trim().toLowerCase();

  const filteredCustomers = customers.filter((customer) => {
    const matchesSearch =
      customer.name.toLowerCase().includes(searchText) ||
      customer.email.toLowerCase().includes(searchText);
    const matchesStatus =
      status === "All" || customer.isBlocked === (status === "Blocked");

    return matchesSearch && matchesStatus;
  });

  function showCustomers(data: Customer[]) {
    // Newest first. ISO dates sort correctly as text.
    data.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    setCustomers(data);
    setHasLoaded(true);
    setLoadError("");
    setIsLoading(false);
  }

  function showLoadError(error: unknown) {
    setLoadError(
      error instanceof Error ? error.message : "Failed to fetch customers.",
    );
    setIsLoading(false);
  }

  // Load the list once, when the page opens
  useEffect(() => {
    getCustomers().then(showCustomers).catch(showLoadError);
  }, []);

  // Used after a change and by the "Try again" button
  async function refreshCustomers() {
    setIsLoading(true);

    // Errors are shown on the page, so this function does not throw
    try {
      showCustomers(await getCustomers());
    } catch (error) {
      showLoadError(error);
    }
  }

  function clearFilters() {
    setSearch("");
    setStatus("All");
  }

  // The API answered 404: remove the old row and fetch the latest list
  async function handleMissingCustomer(missing: Customer) {
    setCustomerToView(null);
    setCustomerToToggle(null);
    setCustomers((current) =>
      current.filter((customer) => customer.id !== missing.id),
    );
    setNotice(
      `The customer "${missing.name || missing.email}" no longer exists.`,
    );
    await refreshCustomers();
  }

  // Opens the popup at once, then fetches the latest details
  async function openDetails(customer: Customer) {
    setNotice("");
    setDetailsError("");
    setIsRefreshingDetails(true);
    setCustomerToView(customer);

    try {
      const latest = await getCustomerById(customer.id);

      setCustomers((current) =>
        current.map((item) => (item.id === latest.id ? latest : item)),
      );
      // Ignore the answer if the admin has closed or changed the popup
      setCustomerToView((current) =>
        current?.id === latest.id ? latest : current,
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await handleMissingCustomer(customer);
      } else {
        setDetailsError("Could not get the latest details.");
      }
    } finally {
      setIsRefreshingDetails(false);
    }
  }

  function openBlockDialog(customer: Customer) {
    setNotice("");
    setCustomerToToggle(customer);
  }

  // Blocks or unblocks the chosen customer
  async function handleToggleBlock() {
    if (!customerToToggle) {
      return;
    }

    try {
      await setCustomerBlocked(
        customerToToggle.id,
        !customerToToggle.isBlocked,
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await handleMissingCustomer(customerToToggle);
        return;
      }
      // The popup stays open and shows the error
      throw error;
    }

    setCustomerToToggle(null);
    await refreshCustomers();
  }

  return (
    <>
      <section
        aria-busy={isLoading}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="space-y-4 p-5">
          <h2 className="text-lg font-semibold">
            All Customers
            {hasLoaded && ` (${filteredCustomers.length})`}
          </h2>

          <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
            <input
              type="search"
              aria-label="Search customers by name or email"
              placeholder="Search by name or email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={inputClass}
            />
            <select
              aria-label="Filter by status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className={inputClass}
            >
              <option value="All">All</option>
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
            Loading customers...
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
              onClick={refreshCustomers}
              className={`${secondaryButtonClass} bg-white`}
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state: there are no customers at all */}
        {hasLoaded && !isLoading && !loadError && customers.length === 0 && (
          <div className="space-y-1 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No customers yet</p>
            <p className="text-sm text-slate-500">
              Customers appear here after they register.
            </p>
          </div>
        )}

        {filteredCustomers.length > 0 && (
          // The old list cannot be changed while a new one is loading
          <fieldset disabled={isLoading} className="min-w-0">
            <CustomerTable
              customers={filteredCustomers}
              onView={openDetails}
              onToggleBlock={openBlockDialog}
            />
          </fieldset>
        )}

        {/* Empty state: the search or filter matches nothing */}
        {customers.length > 0 && filteredCustomers.length === 0 && (
          <div className="space-y-3 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No customers found</p>
            <p className="text-sm text-slate-500">
              Try a different search or status filter.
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

      {customerToView && (
        <CustomerDetailsModal
          customer={customerToView}
          isRefreshing={isRefreshingDetails}
          errorMessage={detailsError}
          onClose={() => setCustomerToView(null)}
        />
      )}

      {customerToToggle && (
        <BlockCustomerDialog
          customer={customerToToggle}
          onConfirm={handleToggleBlock}
          onClose={() => setCustomerToToggle(null)}
        />
      )}
    </>
  );
}
