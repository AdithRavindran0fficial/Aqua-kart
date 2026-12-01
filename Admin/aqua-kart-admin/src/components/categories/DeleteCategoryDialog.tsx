"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { secondaryButtonClass } from "@/components/products/styles";
import type { Category } from "@/types/category";

interface DeleteCategoryDialogProps {
  category: Category;
  // Deletes through the API. It throws an error if deleting fails.
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export default function DeleteCategoryDialog({
  category,
  onConfirm,
  onClose,
}: DeleteCategoryDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleDelete() {
    if (isDeleting) {
      return;
    }

    setErrorMessage("");
    setIsDeleting(true);

    try {
      // The popup closes when deleting succeeds
      await onConfirm();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not delete the category.",
      );
      setIsDeleting(false);
    }
  }

  // The popup cannot be closed while deleting
  function handleClose() {
    if (!isDeleting) {
      onClose();
    }
  }

  return (
    <Modal title="Delete Category" onClose={handleClose}>
      <p className="text-sm text-slate-600">
        Are you sure you want to delete{" "}
        <strong className="text-slate-900">{category.name}</strong>?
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
          disabled={isDeleting}
          className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:ring-4 focus-visible:ring-red-600/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isDeleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </Modal>
  );
}
