"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import Icon from "@/components/dashboard/Icon";
import Sidebar from "@/components/dashboard/Sidebar";

// Page frame: sidebar on the left, header on top, page content below
export default function DashboardShell({ children }: { children: ReactNode }) {
  // Only used on mobile and tablet. The sidebar is always visible on desktop.
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  // The browser may restore this page from memory when Back is pressed.
  // Reloading makes the server check the session again.
  useEffect(() => {
    function reloadIfRestored(event: PageTransitionEvent) {
      if (event.persisted) {
        window.location.reload();
      }
    }

    window.addEventListener("pageshow", reloadIfRestored);
    return () => window.removeEventListener("pageshow", reloadIfRestored);
  }, []);

  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50 text-slate-900">
      {/* Dark background behind the open menu */}
      {isMenuOpen && (
        <div
          onClick={closeMenu}
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transition-all lg:visible lg:static lg:translate-x-0 ${
          isMenuOpen ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <Sidebar onClose={closeMenu} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={isMenuOpen}
              className="cursor-pointer rounded-lg p-2 hover:bg-slate-100 lg:hidden"
            >
              <Icon name="menu" className="size-6" />
            </button>
            <span className="font-semibold">Admin Panel</span>
          </div>

          <Link
            href="/dashboard/profile"
            aria-label="My profile"
            className="flex items-center gap-3 rounded-lg p-1 hover:bg-slate-100"
          >
            <span className="hidden text-sm text-slate-600 sm:block">
              Administrator
            </span>
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-linear-to-br from-cyan-500 to-blue-700 text-sm font-semibold text-white"
            >
              A
            </span>
          </Link>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
