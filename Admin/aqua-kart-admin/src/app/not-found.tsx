import type { Metadata } from "next";
import Link from "next/link";
import { primaryButtonClass } from "@/components/products/styles";
import WaterDropIcon from "@/components/WaterDropIcon";

export const metadata: Metadata = {
  title: "Page not found | Aqua Kart",
};

// Shown for any address that does not exist
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-50 p-4 text-center text-slate-900">
      <WaterDropIcon className="size-12 text-sky-700" />
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-sm text-slate-600">
        This page does not exist or has been moved.
      </p>
      {/* "/" opens the dashboard, or the login page if signed out */}
      <Link href="/" className={primaryButtonClass}>
        Go to home
      </Link>
    </main>
  );
}
