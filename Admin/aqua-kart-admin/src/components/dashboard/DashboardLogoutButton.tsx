"use client";

import { useState } from "react";
import Icon from "@/components/dashboard/Icon";
import { logoutAdmin } from "@/services/authService";

// Uses the existing logout function, then goes to the login page
export default function DashboardLogoutButton() {
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogout() {
    setErrorMessage("");
    setIsLoading(true);

    try {
      await logoutAdmin();
      // A full page load clears every dashboard page kept in memory, so the
      // Back button cannot show them again
      window.location.replace("/login");
    } catch {
      setErrorMessage("Could not sign out. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoading}
        className="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-white/20 px-3 py-2.5 text-sm font-medium transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Icon name="logout" className="size-5" />
        {isLoading ? "Signing out..." : "Sign out"}
      </button>

      {errorMessage && (
        <p role="alert" className="text-sm text-red-200">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
