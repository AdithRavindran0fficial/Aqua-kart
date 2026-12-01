"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import {
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";

interface BookingConfirmDialogProps {
  title: string;
  message: string;
  // Saves through the API. It throws an error if saving fails.
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

// Asks the admin to confirm an important change
export default function BookingConfirmDialog({
  title,
  message,
  onConfirm,
  onClose,
}: BookingConfirmDialogProps) {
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
        error instanceof Error ? error.message : "Could not update the booking.",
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
    <Modal title={title} onClose={handleClose}>
      <p className="text-sm break-words text-slate-600">{message}</p>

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
          Go back
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isSaving}
          className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {isSaving ? "Saving..." : "Confirm"}
        </button>
      </div>
    </Modal>
  );
}
