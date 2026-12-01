"use client";

import { useState, type SubmitEvent } from "react";
import ImageUploadField from "@/components/categories/ImageUploadField";
import Modal from "@/components/Modal";
import FormField from "@/components/products/FormField";
import {
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import type { CategoryInput } from "@/services/categoryService";
import type { Category } from "@/types/category";

interface FormErrors {
  name?: string;
  imageUrl?: string;
}

interface CategoryFormModalProps {
  // null means we are adding a new category
  category: Category | null;
  // Used to stop two categories having the same name
  allCategories: Category[];
  // Saves through the API. It throws an error if saving fails.
  onSave: (input: CategoryInput) => Promise<void>;
  onClose: () => void;
}

export default function CategoryFormModal({
  category,
  allCategories,
  onSave,
  onClose,
}: CategoryFormModalProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? "");
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  function validate() {
    const newErrors: FormErrors = {};
    const newName = name.trim().toLowerCase();
    const url = imageUrl.trim();

    const isDuplicate = allCategories.some(
      (other) =>
        other.id !== category?.id && other.name.toLowerCase() === newName,
    );

    if (newName === "") {
      newErrors.name = "Category name is required.";
    } else if (isDuplicate) {
      newErrors.name = "A category with this name already exists.";
    }
    if (url !== "" && !/^https?:\/\/\S+$/i.test(url)) {
      newErrors.imageUrl = "Enter a link that starts with http:// or https://";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    // Do not send the form twice, or before the new image link has arrived
    if (isSaving || isUploading || !validate()) {
      return;
    }

    setSaveError("");
    setIsSaving(true);

    try {
      // The popup closes when saving succeeds
      await onSave({
        name: name.trim(),
        imageUrl: imageUrl.trim(),
        isActive,
      });
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Could not save the category.",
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
    <Modal
      title={category ? "Edit Category" : "Add Category"}
      onClose={handleClose}
    >
      {/* noValidate: we show our own error messages */}
      <form noValidate onSubmit={handleSubmit}>
        {/* A disabled fieldset disables every input and button inside it */}
        <fieldset disabled={isSaving} className="space-y-4">
          <FormField label="Category name" error={errors.name}>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          </FormField>

          <ImageUploadField
            imageUrl={imageUrl}
            error={errors.imageUrl}
            isUploading={isUploading}
            onImageUrlChange={setImageUrl}
            onUploadingChange={setIsUploading}
          />

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="size-4 accent-sky-700"
            />
            Active
          </label>

          {saveError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {saveError}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {isSaving
                ? "Saving..."
                : isUploading
                  ? "Uploading image..."
                  : category
                    ? "Save changes"
                    : "Add category"}
            </button>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
