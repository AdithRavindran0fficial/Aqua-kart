"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import DashboardLogoutButton from "@/components/dashboard/DashboardLogoutButton";
import Icon from "@/components/dashboard/Icon";
import WaterDropIcon from "@/components/WaterDropIcon";

// Add "href" to an item when its page has been built
const navItems = [
  { label: "Dashboard", icon: "dashboard", href: "/dashboard" },
  { label: "Products", icon: "products", href: "/dashboard/products" },
  { label: "Categories", icon: "categories", href: "/dashboard/categories" },
  { label: "Customers", icon: "customers", href: "/dashboard/customers" },
  { label: "Dealers", icon: "dealers", href: "/dashboard/dealers" },
  { label: "Orders", icon: "orders", href: "/dashboard/orders" },
  {
    label: "Service Bookings",
    icon: "services",
    href: "/dashboard/services",
  },
  {
    label: "Notifications",
    icon: "notifications",
    href: "/dashboard/notifications",
  },
];

const itemClass = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm";

export default function Sidebar({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-linear-to-b from-cyan-700 via-sky-800 to-blue-950 text-white">
      <div className="flex items-center justify-between px-5 py-5">
        <div className="flex items-center gap-3">
          <WaterDropIcon className="size-8" />
          <span className="text-lg font-semibold">Aqua Kart</span>
        </div>

        {/* Close button for mobile and tablet */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="cursor-pointer rounded-lg p-1 hover:bg-white/10 lg:hidden"
        >
          <Icon name="close" className="size-6" />
        </button>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3">
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.label}>
              {item.href ? (
                <Link
                  href={item.href}
                  onClick={onClose}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`${itemClass} font-medium transition ${
                    pathname === item.href
                      ? "bg-white text-sky-800 shadow-lg"
                      : "text-sky-100 hover:bg-white/10"
                  }`}
                >
                  <Icon name={item.icon} className="size-5" />
                  {item.label}
                </Link>
              ) : (
                <span
                  title="Coming soon"
                  aria-disabled="true"
                  className={`${itemClass} cursor-default text-sky-100/70`}
                >
                  <Icon name={item.icon} className="size-5" />
                  {item.label}
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-white/15 p-3">
        <DashboardLogoutButton />
      </div>
    </div>
  );
}
