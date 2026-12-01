import type { Metadata } from "next";
import OrderManager from "@/components/orders/OrderManager";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: "Orders | Aqua Kart",
};

export default async function OrdersPage() {
  await requireAdmin();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-cyan-600 via-sky-700 to-blue-900 p-6 text-white">
        <div className="absolute -top-16 -right-10 size-48 rounded-full bg-white/10" />
        <h1 className="relative text-2xl font-bold">Orders</h1>
        <p className="relative mt-1 text-sm text-sky-100">
          Track customer and dealer orders and update their status.
        </p>
      </div>

      <OrderManager />
    </div>
  );
}
