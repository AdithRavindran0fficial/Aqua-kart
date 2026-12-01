import Icon from "@/components/dashboard/Icon";
import type { SummaryCard } from "@/types/dashboard";

export default function StatCard({ card }: { card: SummaryCard }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-lg hover:shadow-sky-900/5">
      <div>
        <p className="text-sm text-slate-600">{card.title}</p>
        <p className="mt-2 text-3xl font-bold">{card.value}</p>
        <p className="mt-1 text-xs text-slate-500">{card.note}</p>
      </div>
      <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-cyan-500 to-blue-700 text-white shadow-lg shadow-sky-600/30">
        <Icon name={card.icon} className="size-6" />
      </div>
    </div>
  );
}
