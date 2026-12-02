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
import {
  isValidPrice,
  isValidStock,
  PRICE_ORDER_MESSAGE,
  RETAIL_PRICE_MESSAGE,
  STOCK_MESSAGE,
  WHOLESALE_PRICE_MESSAGE,
} from "@/lib/product-rules";
import type { Category } from "@/types/category";
import type { Product, ProductInput } from "@/types/product";

interface FormErrors {
  name?: string;
  description?: string;
  category?: string;
  imageUrl?: string;
  retailPrice?: string;
  wholesalePrice?: string;
  stockQuantity?: string;
}

interface ProductFormModalProps {
  // null means we are adding a new product
  product: Product | null;
  categories: Category[];
  isLoadingCategories: boolean;
  categoryError: string;
  onRetryCategories: () => void;
  // Saves through the API. It throws an error if saving fails.
  onSave: (input: ProductInput) => Promise<void>;
  onClose: () => void;
}

// An empty box is not the number 0
function toNumber(text: string) {
  return text.trim() === "" ? NaN : Number(text);
}

export default function ProductFormModal({
  product,
  categories,
  isLoadingCategories,
  categoryError,
  onRetryCategories,
  onSave,
  onClose,
}: ProductFormModalProps) {
  // Number inputs are kept as text while the user is typing
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  // null means the admin has not changed the category yet
  const [chosenCategoryId, setChosenCategoryId] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [retailPrice, setRetailPrice] = useState(
    product ? String(product.retailPrice) : "",
  );
  const [wholesalePrice, setWholesalePrice] = useState(
    String(product?.wholesalePrice ?? ""),
  );
  const [stockQuantity, setStockQuantity] = useState(
    product ? String(product.stockQuantity) : "",
  );
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Active categories, plus the product's current one even if it is inactive
  const categoryOptions = categories.filter(
    (item) => item.isActive || item.id === product?.categoryId,
  );

  // Undefined if nothing is selected, or the category no longer exists
  const selectedCategory = categoryOptions.find(
    (item) => item.id === (chosenCategoryId ?? product?.categoryId),
  );

  function validate() {
    const newErrors: FormErrors = {};
    const url = imageUrl.trim();
    const retail = toNumber(retailPrice);
    const wholesale = toNumber(wholesalePrice);

    if (name.trim() === "") {
      newErrors.name = "Product name is required.";
    }
    if (description.trim() === "") {
      newErrors.description = "Description is required.";
    }
    if (!selectedCategory) {
      newErrors.category = "Please select a category.";
    }
    if (url !== "" && !/^https?:\/\/\S+$/i.test(url)) {
      newErrors.imageUrl = "Enter a link that starts with http:// or https://";
    }
    if (!isValidPrice(retail)) {
      newErrors.retailPrice = RETAIL_PRICE_MESSAGE;
    }
    if (!isValidPrice(wholesale)) {
      newErrors.wholesalePrice = WHOLESALE_PRICE_MESSAGE;
    } else if (isValidPrice(retail) && wholesale >= retail) {
      newErrors.wholesalePrice = PRICE_ORDER_MESSAGE;
    }
    if (!isValidStock(toNumber(stockQuantity))) {
      newErrors.stockQuantity = STOCK_MESSAGE;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    // Do not send the form twice, or before the new image link has arrived
    if (isSaving || isUploading || !validate() || !selectedCategory) {
      return;
    }

    setSaveError("");
    setIsSaving(true);

    try {
      // The popup closes when saving succeeds
      await onSave({
        name: name.trim(),
        description: description.trim(),
        categoryId: selectedCategory.id,
        imageUrl: imageUrl.trim(),
        retailPrice: Number(retailPrice),
        wholesalePrice: Number(wholesalePrice),
        stockQuantity: Number(stockQuantity),
        isActive,
        isFeatured,
      });
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Could not save the product.",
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
      title={product ? "Edit Product" : "Add Product"}
      onClose={handleClose}
    >
      {/* noValidate: we show our own error messages */}
      <form noValidate onSubmit={handleSubmit}>
        {/* A disabled fieldset disables every input and button inside it */}
        <fieldset disabled={isSaving} className="space-y-4">
          <FormField label="Product name" error={errors.name}>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          </FormField>

          <FormField label="Description" error={errors.description}>
            <textarea
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={inputClass}
            />
          </FormField>

          <div>
            <FormField label="Category" error={errors.category}>
              <select
                value={selectedCategory?.id ?? ""}
                onChange={(event) => setChosenCategoryId(event.target.value)}
                className={inputClass}
              >
                <option value="">
                  {isLoadingCategories
                    ? "Loading categories..."
                    : "Select a category"}
                </option>
                {categoryOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.isActive ? item.name : `${item.name} (inactive)`}
                  </option>
                ))}
              </select>
            </FormField>

            {categoryError && (
              <p role="alert" className="mt-1 text-xs text-red-700">
                {categoryError}{" "}
                <button
                  type="button"
                  onClick={onRetryCategories}
                  className="cursor-pointer font-semibold underline"
                >
                  Try again
                </button>
              </p>
            )}

            {!isLoadingCategories &&
              !categoryError &&
              categoryOptions.length === 0 && (
                <p className="mt-1 text-xs text-slate-600">
                  No active categories. Add one on the Categories page first.
                </p>
              )}
          </div>

          <ImageUploadField
            label="Product image (optional)"
            imageUrl={imageUrl}
            error={errors.imageUrl}
            isUploading={isUploading}
            onImageUrlChange={setImageUrl}
            onUploadingChange={setIsUploading}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Retail price (₹)" error={errors.retailPrice}>
              <input
                type="number"
                min="0"
                step="0.01"
                value={retailPrice}
                onChange={(event) => setRetailPrice(event.target.value)}
                className={inputClass}
              />
            </FormField>

            <FormField
              label="Wholesale price (₹)"
              error={errors.wholesalePrice}
            >
              <input
                type="number"
                min="0"
                step="0.01"
                value={wholesalePrice}
                onChange={(event) => setWholesalePrice(event.target.value)}
                className={inputClass}
              />
            </FormField>

            <FormField label="Stock quantity" error={errors.stockQuantity}>
              <input
                type="number"
                min="0"
                step="1"
                value={stockQuantity}
                onChange={(event) => setStockQuantity(event.target.value)}
                className={inputClass}
              />
            </FormField>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="size-4 accent-sky-700"
            />
            Active
          </label>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(event) => setIsFeatured(event.target.checked)}
              className="size-4 accent-sky-700"
            />
            Featured on the app home page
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
                  : product
                    ? "Save changes"
                    : "Add product"}
            </button>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
