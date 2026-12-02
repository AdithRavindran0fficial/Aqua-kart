import Icon from "@/components/dashboard/Icon";
import StatusBadge from "@/components/dashboard/StatusBadge";
import ProductImage from "@/components/products/ProductImage";
import type { Category } from "@/types/category";
import type { Product } from "@/types/product";

const headings = [
  "Image",
  "Product Name",
  "Category",
  "Retail Price",
  "Wholesale Price",
  "Stock",
  "Status",
  "Actions",
];

interface ProductTableProps {
  products: Product[];
  categories: Category[];
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

function formatPrice(price: number) {
  return `₹${price.toLocaleString("en-IN")}`;
}

export default function ProductTable({
  products,
  categories,
  onEdit,
  onDelete,
}: ProductTableProps) {
  // The product stores only the category ID
  function getCategoryName(categoryId: string) {
    return categories.find((item) => item.id === categoryId)?.name ?? "—";
  }

  return (
    // The table scrolls sideways on small screens
    <div className="overflow-x-auto">
      <table className="w-full min-w-3xl text-left text-sm">
        <thead className="border-y border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col" className="px-3 py-3 font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {products.map((product) => (
            <tr key={product.id} className="hover:bg-sky-50/50">
              <td className="px-3 py-3">
                <ProductImage url={product.imageUrl} name={product.name} />
              </td>
              <td className="px-3 py-3 font-medium">{product.name}</td>
              <td className="px-3 py-3 text-slate-600">
                {getCategoryName(product.categoryId)}
              </td>
              <td className="px-3 py-3 font-medium whitespace-nowrap">
                {formatPrice(product.retailPrice)}
              </td>
              <td className="px-3 py-3 whitespace-nowrap">
                {product.wholesalePrice === null ? (
                  <span className="text-slate-500">Not set</span>
                ) : (
                  formatPrice(product.wholesalePrice)
                )}
              </td>
              <td className="px-3 py-3">
                {product.stockQuantity === 0 ? (
                  <span className="font-medium whitespace-nowrap text-red-700">
                    Out of stock
                  </span>
                ) : (
                  product.stockQuantity
                )}
              </td>
              <td className="px-3 py-3">
                <StatusBadge status={product.isActive ? "Active" : "Inactive"} />
                {product.isFeatured && (
                  <p className="mt-1 text-xs font-medium text-amber-700">★ Featured</p>
                )}
              </td>
              <td className="px-3 py-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    aria-label={`Edit ${product.name}`}
                    title="Edit"
                    className="cursor-pointer rounded-lg p-2 text-sky-700 hover:bg-sky-100"
                  >
                    <Icon name="edit" className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(product)}
                    // An inactive product is already deactivated
                    disabled={!product.isActive}
                    aria-label={`Deactivate ${product.name}`}
                    title="Deactivate"
                    className="cursor-pointer rounded-lg p-2 text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Icon name="delete" className="size-5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {products.length === 0 && (
        <p className="px-5 py-10 text-center text-sm text-slate-500">
          No products found.
        </p>
      )}
    </div>
  );
}
