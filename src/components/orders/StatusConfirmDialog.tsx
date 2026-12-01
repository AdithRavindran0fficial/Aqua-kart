"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import StatusBadge from "@/components/dashboard/StatusBadge";
import {
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import { getStatusLabel } from "@/lib/order-rules";
import type { StatusField } from "@/types/order";

interface StatusConfirmDialogProps {
  orderId: string;
  field: StatusField;
  from: string;
  to: string;
  // Saves through the API. It throws an error if saving fails.
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export default function StatusConfirmDialog({
  orderId,
  field,
  from,
  to,
  onConfirm,
  onClose,
}: StatusConfirmDialogProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const name = field === "orderStatus" ? "order status" : "payment status";

  async function handleConfirm() {
    if (isSaving) {
      return;
    }

    setErrorMessage("");
    setIsSaving(true);

    try {
      // The popup closes when saving succeeds
      await onConfirm();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not update the order.",
      );
      setIsSaving(false);
    }
  }

  // The popup cannot be closed while saving
  function handleClose() {
    if (!isSaving) {
      onClose();
    }
  }

  return (
    <Modal title="Confirm Status Change" onClose={handleClose}>
      <p className="text-sm text-slate-600">
        Change the {name} of order{" "}
        <strong className="break-all text-slate-900">{orderId}</strong>?
      </p>
      <p className="mt-3 flex items-center gap-2 text-sm">
        <StatusBadge status={getStatusLabel(from)} />
        <span>to</span>
        <StatusBadge status={getStatusLabel(to)} />
      </p>

      {to === "cancelled" && (
        <p className="mt-3 text-sm text-amber-800">
          Cancelling does not refund the payment or restore stock.
        </p>
      )}
      {to === "refunded" && (
        <p className="mt-3 text-sm text-amber-800">
          This only records the refund. Return the money through your payment
          provider.
        </p>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {errorMessage}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={handleClose}
          disabled={isSaving}
          className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isSaving}
          className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {isSaving ? "Saving..." : "Confirm update"}
        </button>
      </div>
    </Modal>
  );
}
