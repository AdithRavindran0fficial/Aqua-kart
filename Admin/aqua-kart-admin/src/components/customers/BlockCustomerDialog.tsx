"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import {
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import type { Customer } from "@/types/customer";

const dangerButtonClass =
  "cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:ring-4 focus-visible:ring-red-600/30 focus-visible:outline-none";

interface BlockCustomerDialogProps {
  customer: Customer;
  // Saves through the API. It throws an error if saving fails.
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

// Asks for confirmation before blocking or unblocking
export default function BlockCustomerDialog({
  customer,
  onConfirm,
  onClose,
}: BlockCustomerDialogProps) {
  const action = customer.isBlocked ? "Unblock" : "Block";
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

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
        error instanceof Error
          ? error.message
          : "Could not update the customer.",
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
    <Modal title={`${action} Customer`} onClose={handleClose}>
      <p className="text-sm text-slate-600">
        Are you sure you want to {action.toLowerCase()}{" "}
        <strong className="text-slate-900">
          {customer.name || customer.email || "this customer"}
        </strong>
        ?
      </p>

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
          className={`${
            action === "Block" ? dangerButtonClass : primaryButtonClass
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {isSaving ? "Saving..." : action}
        </button>
      </div>
    </Modal>
  );
}
