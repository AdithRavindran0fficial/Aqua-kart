"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/dashboard/Icon";
import DeleteProductDialog from "@/components/products/DeleteProductDialog";
import ProductFilters from "@/components/products/ProductFilters";
import ProductFormModal from "@/components/products/ProductFormModal";
import ProductTable from "@/components/products/ProductTable";
import {
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import useCategories from "@/hooks/useCategories";
import { ApiError } from "@/services/categoryService";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "@/services/productService";
import type { Product, ProductInput } from "@/types/product";

// Holds the product list and decides which popup is open
export default function ProductManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // False until the list has been fetched successfully at least once
  const [hasLoaded, setHasLoaded] = useState(false);
  // Message shown when a product no longer exists
  const [notice, setNotice] = useState("");

  const { categories, isLoadingCategories, categoryError, reloadCategories } =
    useCategories();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const matchesCategory = category === "" || product.categoryId === category;
    const matchesStatus =
      status === "" || product.isActive === (status === "active");

    return matchesSearch && matchesCategory && matchesStatus;
  });

  function showProducts(data: Product[]) {
    // Newest first. ISO dates sort correctly as text.
    data.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    setProducts(data);
    setHasLoaded(true);
    setLoadError("");
    setIsLoading(false);
  }

  function showLoadError(error: unknown) {
    setLoadError(
      error instanceof Error ? error.message : "Failed to fetch products.",
    );
    setIsLoading(false);
  }

  // Load the list once, when the page opens
  useEffect(() => {
    getProducts().then(showProducts).catch(showLoadError);
  }, []);

  // Used after a change and by the "Try again" button
  async function refreshProducts() {
    setIsLoading(true);

    // Errors are shown on the page, so this function does not throw
    try {
      showProducts(await getProducts());
    } catch (error) {
      showLoadError(error);
    }
  }

  function openAddForm() {
    reloadCategories(); // get the latest categories
    setNotice("");
    setProductToEdit(null);
    setIsFormOpen(true);
  }

  function openEditForm(product: Product) {
    reloadCategories();
    setNotice("");
    setProductToEdit(product);
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setProductToEdit(null);
  }

  function openDeleteDialog(product: Product) {
    setNotice("");
    setProductToDelete(product);
  }

  // The API answered 404: remove the old row and fetch the latest list
  async function handleMissingProduct(missing: Product) {
    closeForm();
    setProductToDelete(null);
    setProducts((current) =>
      current.filter((product) => product.id !== missing.id),
    );
    setNotice(
      `The product "${missing.name}" no longer exists. It may have been removed elsewhere.`,
    );
    await refreshProducts();
  }

  async function handleSave(input: ProductInput) {
    // Errors thrown from here keep the popup open, and the popup shows them
    if (productToEdit) {
      try {
        await updateProduct(productToEdit.id, input);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          await handleMissingProduct(productToEdit);
          return;
        }
        throw error;
      }
    } else {
      await createProduct(input);
    }

    closeForm();
    await refreshProducts();
  }

  async function handleDelete() {
    if (!productToDelete) {
      return;
    }

    try {
      await deleteProduct(productToDelete.id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await handleMissingProduct(productToDelete);
        return;
      }
      throw error;
    }

    setProductToDelete(null);
    await refreshProducts();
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
              All Products
              {hasLoaded && ` (${filteredProducts.length})`}
            </h2>
            <button
              type="button"
              onClick={openAddForm}
              disabled={!hasLoaded || isLoading}
              className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <Icon name="plus" className="size-4" />
              Add Product
            </button>
          </div>

          {categoryError && (
            <p role="alert" className="text-sm text-red-700">
              {categoryError}
            </p>
          )}

          <ProductFilters
            categories={categories}
            search={search}
            category={category}
            status={status}
            onSearchChange={setSearch}
            onCategoryChange={setCategory}
            onStatusChange={setStatus}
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
            Loading products...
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
              onClick={refreshProducts}
              className={`${secondaryButtonClass} bg-white`}
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state: there are no products at all */}
        {hasLoaded && !isLoading && !loadError && products.length === 0 && (
          <div className="space-y-1 border-t border-slate-200 px-5 py-12 text-center">
            <p className="font-semibold">No products yet</p>
            <p className="text-sm text-slate-500">
              Click Add Product to create your first one.
            </p>
          </div>
        )}

        {/* The table shows its own message if the filters match nothing */}
        {products.length > 0 && (
          // The old list cannot be edited while a new one is loading
          <fieldset disabled={isLoading} className="min-w-0">
            <ProductTable
              products={filteredProducts}
              categories={categories}
              onEdit={openEditForm}
              onDelete={openDeleteDialog}
            />
          </fieldset>
        )}
      </section>

      {isFormOpen && (
        <ProductFormModal
          product={productToEdit}
          categories={categories}
          isLoadingCategories={isLoadingCategories}
          categoryError={categoryError}
          onRetryCategories={reloadCategories}
          onSave={handleSave}
          onClose={closeForm}
        />
      )}

      {productToDelete && (
        <DeleteProductDialog
          product={productToDelete}
          onConfirm={handleDelete}
          onClose={() => setProductToDelete(null)}
        />
      )}
    </>
  );
}
