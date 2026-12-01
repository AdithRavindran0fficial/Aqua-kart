"use client";

import { useState } from "react";
import { inputClass, primaryButtonClass } from "@/components/products/styles";
import { getStatusLabel } from "@/lib/order-rules";

// A dropdown with the allowed next statuses, and an Update button
export default function StatusControl({
  id,
  label,
  options,
  onUpdate,
}: {
  id: string;
  label: string;
  options: string[];
  onUpdate: (status: string) => void;
}) {
  const [choice, setChoice] = useState("");
  // Empty if the chosen status is no longer allowed
  const selected = options.includes(choice) ? choice : "";

  if (options.length === 0) {
    return (
      <div>
        <p className="font-semibold">{label}</p>
        <p className="mt-1 text-slate-500">No further changes are allowed.</p>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <div className="flex gap-3">
        <select
          id={id}
          value={selected}
          onChange={(event) => setChoice(event.target.value)}
          className={`${inputClass} flex-1`}
        >
          <option value="">Choose a new status</option>
          {options.map((status) => (
            <option key={status} value={status}>
              {getStatusLabel(status)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onUpdate(selected)}
          disabled={selected === ""}
          className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          Update
        </button>
      </div>
    </div>
  );
}
