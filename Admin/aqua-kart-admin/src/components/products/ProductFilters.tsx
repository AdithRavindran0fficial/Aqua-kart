import { inputClass } from "@/components/products/styles";
import type { Category } from "@/types/category";

interface ProductFiltersProps {
  categories: Category[];
  search: string;
  category: string;
  status: string;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onStatusChange: (value: string) => void;
}

export default function ProductFilters({
  categories,
  search,
  category,
  status,
  onSearchChange,
  onCategoryChange,
  onStatusChange,
}: ProductFiltersProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_12rem_10rem]">
      <input
        type="search"
        aria-label="Search products by name"
        placeholder="Search products by name"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        className={inputClass}
      />

      <select
        aria-label="Filter by category"
        value={category}
        onChange={(event) => onCategoryChange(event.target.value)}
        className={inputClass}
      >
        <option value="">All categories</option>
        {categories.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by status"
        value={status}
        onChange={(event) => onStatusChange(event.target.value)}
        className={inputClass}
      >
        <option value="">All statuses</option>
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </select>
    </div>
  );
}
