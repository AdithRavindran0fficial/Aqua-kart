import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireAdmin } from "@/lib/session";

// Every page under /dashboard gets the sidebar and header
export default async function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  await requireAdmin();

  return <DashboardShell>{children}</DashboardShell>;
}
