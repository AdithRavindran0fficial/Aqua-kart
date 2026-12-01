"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import {
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import type { Dealer, DealerAction } from "@/types/dealer";

const dangerButtonClass =
  "cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:ring-4 focus-visible:ring-red-600/30 focus-visible:outline-none";

const actionLabels = {
  approve: "Approve",
  reject: "Reject",
  block: "Block",
  unblock: "Unblock",
};

interface DealerConfirmDialogProps {
  dealer: Dealer;
  action: DealerAction;
  // Saves through the API. It throws an error if saving fails.
  onConfirm: (rejectionReason?: string) => Promise<void>;
  onClose: () => void;
}

// One confirmation popup for Approve, Reject, Block and Unblock
export default function DealerConfirmDialog({
  dealer,
  action,
  onConfirm,
  onClose,
}: DealerConfirmDialogProps) {
  const [reason, setReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const label = actionLabels[action];
  const isDangerous = action === "reject" || action === "block";

  async function handleConfirm() {
    if (isSaving) {
      return;
    }

    setErrorMessage("");
    setIsSaving(true);

    try {
      // The popup closes when saving succeeds
      await onConfirm(
        action === "reject" ? reason.trim() || undefined : undefined,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not update the dealer.",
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
    <Modal title={`${label} Dealer`} onClose={handleClose}>
      <p className="text-sm text-slate-600">
        Are you sure you want to {label.toLowerCase()}{" "}
        <strong className="text-slate-900">
          {dealer.name || dealer.email || "this dealer"}
        </strong>
        {dealer.businessName && ` (${dealer.businessName})`}?
      </p>

      {action === "reject" && (
        <label className="mt-4 block text-sm font-medium">
          <span className="mb-1.5 block">Reason (optional)</span>
          <textarea
            rows={3}
            maxLength={500}
            value={reason}
            disabled={isSaving}
            onChange={(event) => setReason(event.target.value)}
            className={inputClass}
          />
        </label>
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
          className={`${
            isDangerous ? dangerButtonClass : primaryButtonClass
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {isSaving ? "Saving..." : label}
        </button>
      </div>
    </Modal>
  );
}
