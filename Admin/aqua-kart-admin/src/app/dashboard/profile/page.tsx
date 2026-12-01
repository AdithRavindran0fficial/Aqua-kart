import type { Metadata } from "next";
import ProfileManager from "@/components/profile/ProfileManager";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: "Profile | Aqua Kart",
};

export default async function ProfilePage() {
  await requireAdmin();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-cyan-600 via-sky-700 to-blue-900 p-6 text-white">
        <div className="absolute -top-16 -right-10 size-48 rounded-full bg-white/10" />
        <h1 className="relative text-2xl font-bold">My Profile</h1>
        <p className="relative mt-1 text-sm text-sky-100">
          View and edit your admin details. Showing sample data.
        </p>
      </div>

      <ProfileManager />
    </div>
  );
}
