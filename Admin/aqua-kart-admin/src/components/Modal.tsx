"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A popup window. It uses the browser's <dialog>, which keeps keyboard focus inside.
export default function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      // Runs when the Escape key is pressed
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Pressing Escape twice can force the browser to close the popup anyway.
      // Open it again, then let onClose decide (it may refuse while saving).
      onClose={() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
          dialog.showModal();
          onClose();
        }
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-900/50"
    >
      <h2 className="mb-4 text-xl font-bold">{title}</h2>
      {children}
    </dialog>
  );
}
