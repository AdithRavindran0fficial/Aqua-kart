"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { getLoginErrorMessage, loginAdmin } from "@/services/authService";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-slate-900 transition placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:ring-4 focus:ring-sky-600/15 focus:outline-none";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      await loginAdmin(email, password);
      router.replace("/dashboard");
      // Make sure the server reads the new cookie
      router.refresh();
    } catch (error) {
      setErrorMessage(getLoginErrorMessage(error));
      setIsLoading(false);
    }
  }

  return (
    // method="post" keeps the password out of the URL if JavaScript has not loaded
    <form method="post" onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={inputClass}
        />
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-cyan-700 to-blue-700 px-4 py-2.5 font-semibold text-white shadow-lg shadow-sky-700/25 transition hover:from-cyan-800 hover:to-blue-800 focus-visible:ring-4 focus-visible:ring-sky-600/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading && (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
          />
        )}
        {isLoading ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
