"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dumbbell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const [inviteQuery, setInviteQuery] = useState("");

useEffect(() => {
  const token = new URLSearchParams(window.location.search).get("invite");

  if (token && /^[a-f0-9]{64}$/i.test(token)) {
    setInviteQuery(`?invite=${encodeURIComponent(token)}`);
  }
}, []);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    const params = new URLSearchParams(window.location.search);
    const inviteToken = params.get("invite");

    if (inviteToken && !/^[a-f0-9]{64}$/i.test(inviteToken)) {
      setError("Invalid invitation link.");
      setLoading(false);
      return;
    }

    const supabase = createClient();

    const nextPath = inviteToken
      ? `/team/accept-invitation?token=${encodeURIComponent(inviteToken)}`
      : "/onboarding";

    const callbackUrl = new URL("/auth/callback", window.location.origin);
    callbackUrl.searchParams.set("next", nextPath);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
        },
        emailRedirectTo: callbackUrl.toString(),
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      router.replace(nextPath);
      router.refresh();
    } else {
      setSuccess(
        "Account created! Please verify your email using the link sent to your inbox. Your invitation will be processed after verification."
      );
    }

    setLoading(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090B10] px-5 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151922] p-8">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex rounded-xl bg-blue-600 p-3">
            <Dumbbell size={28} />
          </div>

          <h1 className="text-3xl font-bold">
            Gym<span className="text-blue-500">OS</span>
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Create your GymOS account
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Full Name
            </label>

            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-xl border border-white/10 bg-[#090B10] px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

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

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Password
            </label>

            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-xl border border-white/10 bg-[#090B10] px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          {success && (
            <p className="text-sm text-green-400">{success}</p>
          )}

          <button
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-3 font-semibold transition hover:bg-blue-500 disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-gray-400">
          Already have an account?{" "}
          <Link
  href={`/login${inviteQuery}`}
  className="font-semibold text-blue-400"
>
  Login
</Link>
        </p>
      </div>
    </main>
  );
}
