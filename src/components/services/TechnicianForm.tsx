"use client";

import { useState, type SubmitEvent } from "react";
import {
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import {
  TECHNICIAN_NAME_LIMIT,
  TECHNICIAN_PHONE_LIMIT,
} from "@/lib/service-rules";
import type { Technician } from "@/types/service";

// Assigns, changes or removes the technician
export default function TechnicianForm({
  technician,
  onSave,
  onRemove,
}: {
  technician: Technician | null;
  // Saves through the API. It throws an error if saving fails.
  onSave: (technician: Technician) => Promise<void>;
  onRemove: () => void;
}) {
  const [name, setName] = useState(technician?.name ?? "");
  const [phone, setPhone] = useState(technician?.phone ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) {
      return;
    }
    if (name.trim() === "") {
      setErrorMessage("Technician name is required.");
      return;
    }

    setErrorMessage("");
    setIsSaving(true);

    try {
      await onSave({ name: name.trim(), phone: phone.trim() });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not save the technician.",
      );
    }
    setIsSaving(false);
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <fieldset disabled={isSaving} className="space-y-2">
        <legend className="mb-1.5 font-semibold">Assigned technician</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            aria-label="Technician name"
            placeholder="Name"
            maxLength={TECHNICIAN_NAME_LIMIT}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
          />
          <input
            type="tel"
            aria-label="Technician phone (optional)"
            placeholder="Phone (optional)"
            maxLength={TECHNICIAN_PHONE_LIMIT}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className={inputClass}
          />
        </div>

        {errorMessage && (
          <p role="alert" className="text-red-700">
            {errorMessage}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {isSaving
              ? "Saving..."
              : technician
                ? "Change technician"
                : "Assign technician"}
          </button>
          {technician && (
            <button
              type="button"
              onClick={onRemove}
              className={secondaryButtonClass}
            >
              Remove
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
