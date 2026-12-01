"use client";

import { useState, type SubmitEvent } from "react";
import { inputClass, primaryButtonClass } from "@/components/products/styles";
import { ADMIN_NOTES_LIMIT } from "@/lib/service-rules";

// Internal notes that only admins can see
export default function NotesForm({
  notes,
  onSave,
}: {
  notes: string;
  // Saves through the API. It throws an error if saving fails.
  onSave: (notes: string) => Promise<void>;
}) {
  const [text, setText] = useState(notes);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    setErrorMessage("");
    setIsSaving(true);

    try {
      await onSave(text.trim());
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not save the notes.",
      );
    }
    setIsSaving(false);
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={isSaving} className="space-y-2">
        <label htmlFor="admin-notes" className="block font-semibold">
          Admin notes (internal)
        </label>
        <textarea
          id="admin-notes"
          rows={3}
          maxLength={ADMIN_NOTES_LIMIT}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className={inputClass}
        />

        {errorMessage && (
          <p role="alert" className="text-red-700">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={text.trim() === notes}
          className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {isSaving ? "Saving..." : "Save notes"}
        </button>
      </fieldset>
    </form>
  );
}
