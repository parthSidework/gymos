"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Dumbbell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function OnboardingPage() {
  const router = useRouter();

  const [gymName, setGymName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(true);

    useEffect(() => {
    async function checkExistingGym() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (gymError) {
        setError("Unable to verify your gym account. Please try again.");
        setChecking(false);
        return;
      }

      if (gymUser?.gym_id) {
        router.replace("/dashboard");
        return;
      }

      setChecking(false);
    }

    checkExistingGym();
  }, [router]);

    async function createGym(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();

    // Verify authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      router.replace("/login");
      return;
    }

    // Prevent duplicate gym creation
    const { data: existingGym, error: existingGymError } = await supabase
      .from("gym_users")
      .select("gym_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingGymError) {
      setError("Unable to verify your existing gym.");
      setLoading(false);
      return;
    }

    if (existingGym?.gym_id) {
      router.replace("/dashboard");
      return;
    }

    // Create gym for new account
    const { error: gymError } = await supabase.rpc(
      "create_gym_for_current_user",
      {
        p_gym_name: gymName.trim(),
      }
    );

    if (gymError) {
      setError(gymError.message);
      setLoading(false);
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

    if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090B10] text-white">
        <p className="text-sm text-gray-400">
          Checking your GymOS account...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090B10] px-5 text-white">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#151922] p-8">

        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex rounded-xl bg-blue-600 p-3">
            <Dumbbell size={28} />
          </div>

          <h1 className="text-2xl font-bold">
            Set Up Your Gym
          </h1>

          <p className="mt-3 text-sm text-gray-400">
            Let's get your fitness business started with GymOS.
          </p>
        </div>

        <form onSubmit={createGym} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Gym Business Name
            </label>

            <input
              required
              minLength={2}
              value={gymName}
              onChange={(e) => setGymName(e.target.value)}
              placeholder="e.g. PowerFit Gym"
              className="w-full rounded-xl border border-white/10 bg-[#090B10] px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          <button
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-3 font-semibold transition hover:bg-blue-500 disabled:opacity-50"
          >
            {loading ? "Setting Up Gym..." : "Create My Gym"}
          </button>

        </form>

      </div>
    </main>
  );
}