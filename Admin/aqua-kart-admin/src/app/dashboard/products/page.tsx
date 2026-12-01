import type { Metadata } from "next";
import ProductManager from "@/components/products/ProductManager";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: "Products | Aqua Kart",
};

export default async function ProductsPage() {
  await requireAdmin();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-cyan-600 via-sky-700 to-blue-900 p-6 text-white">
        <div className="absolute -top-16 -right-10 size-48 rounded-full bg-white/10" />
        <h1 className="relative text-2xl font-bold">Products</h1>
        <p className="relative mt-1 text-sm text-sky-100">
          Manage your product catalog and dealer prices.
        </p>
      </div>

      <ProductManager />
    </div>
  );
}
