"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { secondaryButtonClass } from "@/components/products/styles";
import type { Product } from "@/types/product";

interface DeleteProductDialogProps {
  product: Product;
  // Deactivates through the API. It throws an error if that fails.
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export default function DeleteProductDialog({
  product,
  onConfirm,
  onClose,
}: DeleteProductDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleConfirm() {
    if (isDeleting) {
      return;
    }

    setErrorMessage("");
    setIsDeleting(true);

    try {
      // The popup closes when this succeeds
      await onConfirm();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not deactivate the product.",
      );
      setIsDeleting(false);
    }
  }

  // The popup cannot be closed while working
  function handleClose() {
    if (!isDeleting) {
      onClose();
    }
  }

  return (
    <Modal title="Deactivate Product" onClose={handleClose}>
      <p className="text-sm text-slate-600">
        Are you sure you want to deactivate{" "}
        <strong className="text-slate-900">{product.name}</strong>? It is not
        removed, and you can activate it again by editing it.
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
          onClick={handleConfirm}
          disabled={isDeleting}
          className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:ring-4 focus-visible:ring-red-600/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isDeleting ? "Deactivating..." : "Deactivate"}
        </button>
      </div>
    </Modal>
  );
}
