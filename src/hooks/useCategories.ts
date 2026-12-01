"use client";

import { useEffect, useState } from "react";
import { getCategories } from "@/services/categoryService";
import type { Category } from "@/types/category";

// Fetches the categories, for any component that needs the list
export default function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoryError, setCategoryError] = useState("");

  function showCategories(data: Category[]) {
    // Alphabetical order is easiest to search in a dropdown
    data.sort((a, b) => a.name.localeCompare(b.name));

    setCategories(data);
    setCategoryError("");
    setIsLoadingCategories(false);
  }

  function showError(error: unknown) {
    setCategoryError(
      error instanceof Error ? error.message : "Failed to fetch categories.",
    );
    setIsLoadingCategories(false);
  }

  // Load once, when the component first appears
  useEffect(() => {
    getCategories().then(showCategories).catch(showError);
  }, []);

  function reloadCategories() {
    setIsLoadingCategories(true);
    getCategories().then(showCategories).catch(showError);
  }

  return {
    categories,
    isLoadingCategories,
    categoryError,
    reloadCategories,
  };
}
