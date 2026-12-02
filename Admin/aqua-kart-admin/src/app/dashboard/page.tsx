import type { Metadata } from "next";
import RecentOrdersTable from "@/components/dashboard/RecentOrdersTable";
import StatCard from "@/components/dashboard/StatCard";
import { getDashboardData } from "@/lib/dashboard-stats";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard | Aqua Kart",
};

export default async function DashboardPage() {
  // Checked here too, because a layout does not run again on every navigation
  await requireAdmin();

  // If Firestore fails, the page still opens and shows a message instead of crashing
  const data = await getDashboardData().catch((error) => {
    console.error("Could not load the dashboard:", error);
    return null;
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-cyan-600 via-sky-700 to-blue-900 p-6 text-white">
        <div className="absolute -top-16 -right-10 size-48 rounded-full bg-white/10" />
        <h1 className="relative text-2xl font-bold">Dashboard</h1>
        <p className="relative mt-1 text-sm text-sky-100">
          Overview of your store.
        </p>
      </div>

      {data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.cards.map((card) => (
              <StatCard key={card.title} card={card} />
            ))}
          </div>

          <RecentOrdersTable orders={data.recentOrders} />
        </>
      ) : (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-5 py-6 text-sm text-red-700"
        >
          The dashboard numbers could not be loaded. Refresh the page to try again.
        </p>
      )}
    </div>
  );
}
