import Icon from "@/components/dashboard/Icon";
import StatusBadge from "@/components/dashboard/StatusBadge";
import ProductImage from "@/components/products/ProductImage";
import { formatDate } from "@/lib/format-date";
import type { Category } from "@/types/category";

const headings = ["Image", "Category Name", "Created Date", "Status", "Actions"];

interface CategoryTableProps {
  categories: Category[];
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export default function CategoryTable({
  categories,
  onEdit,
  onDelete,
}: CategoryTableProps) {
  return (
    // The table scrolls sideways on small screens
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm whitespace-nowrap">
        <thead className="border-y border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col" className="px-5 py-3 font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {categories.map((category) => (
            <tr key={category.id} className="hover:bg-sky-50/50">
              <td className="px-5 py-3">
                <ProductImage url={category.imageUrl} name={category.name} />
              </td>
              <td className="px-5 py-3 font-medium">{category.name}</td>
              <td className="px-5 py-3 text-slate-600">
                {formatDate(category.createdDate)}
              </td>
              <td className="px-5 py-3">
                <StatusBadge
                  status={category.isActive ? "Active" : "Inactive"}
                />
              </td>
              <td className="px-5 py-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(category)}
                    aria-label={`Edit ${category.name}`}
                    title="Edit"
                    className="cursor-pointer rounded-lg p-2 text-sky-700 hover:bg-sky-100"
                  >
                    <Icon name="edit" className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(category)}
                    aria-label={`Delete ${category.name}`}
                    title="Delete"
                    className="cursor-pointer rounded-lg p-2 text-red-700 hover:bg-red-50"
                  >
                    <Icon name="delete" className="size-5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {categories.length === 0 && (
        <p className="px-5 py-10 text-center text-sm text-slate-500">
          No categories found.
        </p>
      )}
    </div>
  );
}
