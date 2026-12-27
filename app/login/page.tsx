"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dumbbell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [inviteQuery, setInviteQuery] = useState("");

useEffect(() => {
  const token = new URLSearchParams(window.location.search).get("invite");

  if (token && /^[a-f0-9]{64}$/i.test(token)) {
    setInviteQuery(`?invite=${encodeURIComponent(token)}`);
  }
}, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const inviteToken = new URLSearchParams(window.location.search).get("invite");

    const supabase = createClient();

    const { data, error: loginError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (loginError || !data.user) {
      setError(loginError?.message || "Unable to log in.");
      setLoading(false);
      return;
    }

    if (inviteToken && /^[a-f0-9]{64}$/i.test(inviteToken)) {
      router.replace(
        `/team/accept-invitation?token=${encodeURIComponent(inviteToken)}`
      );
      router.refresh();
      return;
    }

    const { data: gymUser, error: gymError } = await supabase
      .from("gym_users")
      .select("gym_id, role")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (gymError) {
      console.error("Gym association check failed:", gymError);
      setError("Unable to verify your gym account. Please try again.");
      setLoading(false);
      return;
    }

    if (gymUser?.gym_id) {
      router.replace("/dashboard");
    } else {
      router.replace("/onboarding");
    }

    router.refresh();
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
            Welcome back! Login to your account.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              className="w-full rounded-xl border border-white/10 bg-[#090B10] px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>
                    <div className="text-right">
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-blue-400 hover:text-blue-300"
            >
              Forgot Password?
            </Link>
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          <button
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-3 font-semibold transition hover:bg-blue-500 disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Login to GymOS"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-gray-400">
          Don't have an account?{" "}
          <Link
  href={`/register${inviteQuery}`}
  className="font-semibold text-blue-400"
>
  Register
</Link>
        </p>
      </div>
    </main>
  );
}