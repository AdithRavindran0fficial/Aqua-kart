import type { Metadata } from "next";
import RecentOrdersTable from "@/components/dashboard/RecentOrdersTable";
import StatCard from "@/components/dashboard/StatCard";
import { recentOrders, summaryCards } from "@/lib/sample-data";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard | Aqua Kart",
};

export default async function DashboardPage() {
  // Checked here too, because a layout does not run again on every navigation
  await requireAdmin();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-cyan-600 via-sky-700 to-blue-900 p-6 text-white">
        <div className="absolute -top-16 -right-10 size-48 rounded-full bg-white/10" />
        <h1 className="relative text-2xl font-bold">Dashboard</h1>
        <p className="relative mt-1 text-sm text-sky-100">
          Overview of your store. Showing sample data.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summaryCards.map((card) => (
          <StatCard key={card.title} card={card} />
        ))}
      </div>

      <RecentOrdersTable orders={recentOrders} />
    </div>
  );
}
