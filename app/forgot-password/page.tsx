"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
      });

      if (error) {
        setError(error.message);
      } else {
        setMessage(
          "If an account exists for this email, a password reset link will be sent."
        );
      }
    } catch {
      setError("Unable to request a password reset. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090B10] px-5 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151922] p-8">
        <h1 className="text-2xl font-bold text-center">
          Reset your password
        </h1>

        <p className="mt-3 mb-7 text-center text-sm text-gray-400">
          Enter your registered email address to receive a password reset link.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Email Address
            </label>

            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/10 bg-[#090B10] px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          {message && <p className="text-sm text-green-400">{message}</p>}

          <button
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-gray-400">
          <Link href="/login" className="font-semibold text-blue-400">
            Back to Login
          </Link>
        </p>
      </div>
    </main>
  );
}