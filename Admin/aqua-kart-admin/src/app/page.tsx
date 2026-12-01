import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/session";

// The landing page only decides where to send the visitor
export default async function HomePage() {
  const session = await getAdminSession();

  redirect(session ? "/dashboard" : "/login");
}
