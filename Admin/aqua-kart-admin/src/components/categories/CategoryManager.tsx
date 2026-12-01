"use client";

import { useEffect, useState } from "react";
import CategoryFormModal from "@/components/categories/CategoryFormModal";
import CategoryTable from "@/components/categories/CategoryTable";
import DeleteCategoryDialog from "@/components/categories/DeleteCategoryDialog";
import Icon from "@/components/dashboard/Icon";
import {
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import {
  ApiError,
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
  type CategoryInput,
} from "@/services/categoryService";
import type { Category } from "@/types/category";

// Holds the category list and decides which popup is open
export default function CategoryManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // False until the list has been fetched successfully at least once
  const [hasLoaded, setHasLoaded] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null,
  );

  // Message shown when a category was deleted somewhere else
  const [notice, setNotice] = useState("");

  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  function showCategories(data: Category[]) {
    // Newest first. ISO dates sort correctly as text.
    data.sort((a, b) => b.createdDate.localeCompare(a.createdDate));

    setCategories(data);
    setHasLoaded(true);
    setLoadError("");
    setIsLoading(false);
  }

  function showLoadError(error: unknown) {
    setLoadError(
      error instanceof Error ? error.message : "Failed to fetch categories.",
    );
    setIsLoading(false);
  }

  // Load the list once, when the page opens.
  // State changes only in the callbacks, after the request has finished.
  useEffect(() => {
    getCategories().then(showCategories).catch(showLoadError);
  }, []);

  // Used after a change and by the "Try again" button
  async function refreshCategories() {
    setIsLoading(true);

    // Errors are shown on the page, so this function does not throw
    try {
      showCategories(await getCategories());
    } catch (error) {
      showLoadError(error);
    }
  }

  function openAddForm() {
    setNotice("");
    setCategoryToEdit(null);
    setIsFormOpen(true);
  }

  function openEditForm(category: Category) {
    setNotice("");
    setCategoryToEdit(category);
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setCategoryToEdit(null);
  }

  function openDeleteDialog(category: Category) {
    setNotice("");
    setCategoryToDelete(category);
  }

  // The API answered 404: remove the old row and fetch the latest list
  async function handleMissingCategory(missing: Category) {
    closeForm();
    setCategoryToDelete(null);
    setCategories((current) =>
      current.filter((category) => category.id !== missing.id),
    );
    setNotice(
      `The category "${missing.name}" no longer exists. It may have been deleted elsewhere.`,
    );
    await refreshCategories();
  }

  async function handleSave(input: CategoryInput) {
    // Errors thrown from here keep the popup open, and the popup shows them
    if (categoryToEdit) {
      try {
        await updateCategory(categoryToEdit.id, input);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          await handleMissingCategory(categoryToEdit);
          return;
        }
        throw error;
      }
    } else {
      await createCategory(input);
    }

    closeForm();
    await refreshCategories();
  }

  async function handleDelete() {
    if (!categoryToDelete) {
      return;
    }

    try {
      await deleteCategory(categoryToDelete.id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await handleMissingCategory(categoryToDelete);
        return;
      }
      throw error;
    }

    setCategoryToDelete(null);
    await refreshCategories();
  }

  return (
    <>
      <section
        aria-busy={isLoading}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              All Categories
              {hasLoaded && ` (${filteredCategories.length})`}
            </h2>
            {/* Disabled until loaded, so duplicate names can be checked */}
            <button
              type="button"
              onClick={openAddForm}
              disabled={!hasLoaded || isLoading}
              className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <Icon name="plus" className="size-4" />
              Add Category
            </button>
          </div>

          <input
            type="search"
            aria-label="Search categories by name"
            placeholder="Search categories by name"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className={inputClass}
          />
        </div>

        {notice && (
          <p
            role="alert"
            className="border-t border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900"
          >
            {notice}
          </p>
        )}

        {/* Loading state */}
        {isLoading && (
          <div
            role="status"
            className="flex items-center justify-center gap-3 border-t border-slate-200 px-5 py-4 text-sm text-slate-600"
          >
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-sky-200 border-t-sky-700"
            />
            Loading categories...
          </div>
        )}

        {/* Error state */}
        {loadError && !isLoading && (
          <div
            role="alert"
            className="space-y-3 border-t border-red-200 bg-red-50 px-5 py-6 text-center"
          >
            <p className="text-sm text-red-700">{loadError}</p>
            <button
              type="button"
              onClick={refreshCategories}
              className={`${secondaryButtonClass} bg-white`}
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state: there are no categories at all */}
        {hasLoaded && !isLoading && !loadError && categories.length === 0 && (
          <div className="space-y-1 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No categories yet</p>
            <p className="text-sm text-slate-500">
              Click Add Category to create your first one.
            </p>
          </div>
        )}

        {/* The table shows its own message if the search matches nothing */}
        {categories.length > 0 && (
          // The old list cannot be edited while a new one is loading
          <fieldset disabled={isLoading} className="min-w-0">
            <CategoryTable
              categories={filteredCategories}
              onEdit={openEditForm}
              onDelete={openDeleteDialog}
            />
          </fieldset>
        )}
      </section>

      {isFormOpen && (
        <CategoryFormModal
          category={categoryToEdit}
          allCategories={categories}
          onSave={handleSave}
          onClose={closeForm}
        />
      )}

      {categoryToDelete && (
        <DeleteCategoryDialog
          category={categoryToDelete}
          onConfirm={handleDelete}
          onClose={() => setCategoryToDelete(null)}
        />
      )}
    </>
  );
}
