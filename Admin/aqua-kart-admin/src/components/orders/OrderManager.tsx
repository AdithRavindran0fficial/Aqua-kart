"use client";

import { useEffect, useRef, useState } from "react";
import OrderDetailsModal from "@/components/orders/OrderDetailsModal";
import OrderFilters, {
  emptyFilters,
  type OrderFilterValues,
} from "@/components/orders/OrderFilters";
import OrderTable from "@/components/orders/OrderTable";
import Pagination from "@/components/orders/Pagination";
import StatusConfirmDialog from "@/components/orders/StatusConfirmDialog";
import { secondaryButtonClass } from "@/components/products/styles";
import { ApiError } from "@/services/categoryService";
import {
  getOrderById,
  getOrders,
  updateOrder,
} from "@/services/orderService";
import type {
  Order,
  OrderDetails,
  OrderUpdate,
  StatusField,
} from "@/types/order";

const PAGE_SIZE = 10;

interface PendingChange {
  // The order being changed. It can be a row in the list, with no popup open.
  orderId: string;
  orderNumber: string;
  field: StatusField;
  from: string;
  to: string;
}

// The date in the viewer's time zone, as YYYY-MM-DD like the date inputs
function toLocalDay(isoText: string) {
  const date = new Date(isoText);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-CA");
}

// Holds the order list and decides which popup is open
export default function OrderManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filters, setFilters] = useState<OrderFilterValues>(emptyFilters);
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // False until the list has been fetched successfully at least once
  const [hasLoaded, setHasLoaded] = useState(false);
  // Message shown when an order no longer exists
  const [notice, setNotice] = useState("");

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [details, setDetails] = useState<OrderDetails | null>(null);
  const [detailsError, setDetailsError] = useState("");
  const [pendingChange, setPendingChange] = useState<PendingChange | null>(null);
  // The open order, so a late answer for another order can be ignored
  const openOrderId = useRef("");

  const searchText = filters.search.trim().toLowerCase();

  const filteredOrders = orders.filter((order) => {
    const day = toLocalDay(order.createdAt);

    return (
      [order.id, order.orderNumber, order.buyer.name, order.buyer.email].some(
                (text) => text.toLowerCase().includes(searchText),
      ) &&
      (filters.orderStatus === "" ||
        order.orderStatus === filters.orderStatus) &&
      (filters.paymentStatus === "" ||
        order.paymentStatus === filters.paymentStatus) &&
      (filters.buyerRole === "" || order.buyerRole === filters.buyerRole) &&
      (filters.dateFrom === "" || day >= filters.dateFrom) &&
      (filters.dateTo === "" || (day !== "" && day <= filters.dateTo))
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  // Stay within range if the list becomes shorter
  const currentPage = Math.min(page, totalPages);
  const pageOrders = filteredOrders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function showOrders(data: Order[]) {
    setOrders(data);
    setHasLoaded(true);
    setLoadError("");
    setIsLoading(false);
  }

  function showLoadError(error: unknown) {
    setLoadError(
      error instanceof Error ? error.message : "Failed to fetch orders.",
    );
    setIsLoading(false);
  }

  // Load the list once, when the page opens
  useEffect(() => {
    getOrders().then(showOrders).catch(showLoadError);
  }, []);

  // Used after a change and by the "Try again" button
  async function refreshOrders() {
    setIsLoading(true);

    // Errors are shown on the page, so this function does not throw
    try {
      showOrders(await getOrders());
    } catch (error) {
      showLoadError(error);
    }
  }

  function changeFilters(values: OrderFilterValues) {
    setFilters(values);
    setPage(1);
  }

  function closeDetails() {
    openOrderId.current = "";
    setSelectedOrder(null);
    setDetails(null);
    setPendingChange(null);
  }

  // The API answered 404: remove the old row and fetch the latest list
  async function handleMissingOrder(id: string) {
    closeDetails();
    setOrders((current) => current.filter((order) => order.id !== id));
    setNotice(`The order ${id} no longer exists.`);
    await refreshOrders();
  }

  async function loadDetails(id: string) {
    setDetailsError("");

    try {
      const latest = await getOrderById(id);

      if (openOrderId.current === id) {
        setDetails(latest);
      }
    } catch (error) {
      if (openOrderId.current !== id) {
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        await handleMissingOrder(id);
      } else {
        setDetailsError(
          error instanceof Error ? error.message : "Failed to fetch the order.",
        );
      }
    }
  }

  function openDetails(order: Order) {
    setNotice("");
    setDetails(null);
    setSelectedOrder(order);
    openOrderId.current = order.id;
    loadDetails(order.id);
  }

  function askToUpdate(field: StatusField, status: string) {
    if (details) {
      setPendingChange({
        orderId: details.id,
        orderNumber: details.orderNumber,
        field,
        from: details[field],
        to: status,
      });
    }
  }

  // The dropdown in a table row. It uses the same confirmation as the popup.
  function askToUpdateFromRow(order: Order, status: string) {
    if (status === "") return;

    setNotice("");
    setPendingChange({
      orderId: order.id,
      orderNumber: order.orderNumber,
      field: "orderStatus",
      from: order.orderStatus,
      to: status,
    });
  }

  async function handleConfirm() {
    if (!pendingChange) {
      return;
    }

    const id = pendingChange.orderId;

    try {
      await updateOrder(id, {
        [pendingChange.field]: pendingChange.to,
      } as OrderUpdate);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await handleMissingOrder(id);
        return;
      }
      // 409 means the order was changed elsewhere, so get the latest data
      if (error instanceof ApiError && error.status === 409) {
        if (openOrderId.current === id) loadDetails(id);
        refreshOrders();
      }
      // The popup stays open and shows the error
      throw error;
    }

    setPendingChange(null);
    // The popup is refreshed only if it shows this order
    await Promise.all([
      openOrderId.current === id ? loadDetails(id) : Promise.resolve(),
      refreshOrders(),
    ]);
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
              All Orders
              {hasLoaded && ` (${filteredOrders.length})`}
            </h2>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => changeFilters(emptyFilters)}
                className={secondaryButtonClass}
              >
                Clear filters
              </button>
              <button
                type="button"
                onClick={refreshOrders}
                disabled={isLoading}
                className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
              >
                Refresh
              </button>
            </div>
          </div>

          <OrderFilters values={filters} onChange={changeFilters} />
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
            Loading orders...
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
              onClick={refreshOrders}
              className={`${secondaryButtonClass} bg-white`}
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state: there are no orders at all */}
        {hasLoaded && !isLoading && !loadError && orders.length === 0 && (
          <div className="space-y-1 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No orders yet</p>
            <p className="text-sm text-slate-500">
              Orders appear here after customers or dealers place them.
            </p>
          </div>
        )}

        {pageOrders.length > 0 && (
          <fieldset disabled={isLoading} className="min-w-0">
            <OrderTable
              orders={pageOrders}
              onView={openDetails}
              onChangeStatus={askToUpdateFromRow}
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
        {orders.length > 0 && filteredOrders.length === 0 && (
          <div className="space-y-1 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No orders found</p>
            <p className="text-sm text-slate-500">
              Try a different search or filter.
            </p>
          </div>
        )}
      </section>

      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          details={details}
          errorMessage={detailsError}
          onRetry={() => loadDetails(selectedOrder.id)}
          onUpdate={askToUpdate}
          onClose={closeDetails}
        />
      )}

      {/* Opens on top of the details popup, or on its own from a table row */}
      {pendingChange && (
        <StatusConfirmDialog
          orderId={pendingChange.orderNumber || pendingChange.orderId}
          field={pendingChange.field}
          from={pendingChange.from}
          to={pendingChange.to}
          onConfirm={handleConfirm}
          onClose={() => setPendingChange(null)}
        />
      )}
    </>
  );
}
