import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import WaterDropIcon from "@/components/WaterDropIcon";
import { getAdminSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Admin Login | Aqua Kart",
};

const features = [
  "Manage products, categories and stock",
  "Track orders and service requests",
  "Approve and support your dealers",
];

export default async function LoginPage() {
  const session = await getAdminSession();

  // Signed-in admins do not need to see the login page
  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="flex h-dvh overflow-hidden bg-slate-50 text-slate-900">
      {/* Brand panel, shown on large screens only */}
      <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-linear-to-br from-cyan-600 via-sky-700 to-blue-900 p-8 text-white lg:flex">
        {/* Soft background circles */}
        <div className="absolute -top-24 -right-24 size-96 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-20 size-112 rounded-full bg-cyan-300/10" />

        <div className="relative flex items-center gap-3">
          <WaterDropIcon className="size-9" />
          <span className="text-xl font-semibold">Aqua Kart</span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl leading-tight font-bold">
            Pure water, managed simply.
          </h2>
          <ul className="mt-8 space-y-4 text-sky-100">
            {features.map((feature) => (
              <li key={feature} className="flex items-center gap-3">
                <WaterDropIcon className="size-4 shrink-0 text-cyan-300" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-sky-200">Admin Panel</p>
      </section>

      {/* Login card */}
      <section className="flex flex-1 overflow-y-auto bg-linear-to-b from-sky-50 to-slate-100 p-4">
        <div className="m-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-sky-900/5 sm:px-8">
          <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-cyan-500 to-blue-700 text-white shadow-lg shadow-sky-600/30">
            <WaterDropIcon className="size-7" />
          </div>

          <h1 className="text-2xl font-bold">Welcome back</h1>
          <p className="mt-1 mb-5 text-sm text-slate-600">
            Sign in to the Aqua Kart admin panel
          </p>
          <LoginForm />
          <p className="mt-4 text-center text-xs text-slate-500">
            Only authorized administrators can sign in.
          </p>
        </div>
      </section>
    </main>
  );
}
