"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dumbbell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AcceptInvitationPage() {
  const router = useRouter();

  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("Checking your invitation...");

  useEffect(() => {
    async function acceptInvitation() {
      const params = new URLSearchParams(window.location.search);
      const invitationToken = params.get("token") || "";

      if (!/^[a-f0-9]{64}$/i.test(invitationToken)) {
        setMessage("This invitation link is invalid.");
        setLoading(false);
        return;
      }

      setToken(invitationToken);

      const supabase = createClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        setMessage("Please log in or register using your invited email address.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch("/api/team/invitations/accept", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token: invitationToken }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          setMessage(
            result.error || "Unable to accept this invitation."
          );
          setLoading(false);
          return;
        }

        setMessage("Invitation accepted! Redirecting to your dashboard...");

        router.replace("/dashboard");
        router.refresh();
      } catch {
        setMessage("Unable to process your invitation. Please try again.");
        setLoading(false);
      }
    }

    acceptInvitation();
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090B10] px-5 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151922] p-8 text-center">
        <div className="mb-6 inline-flex rounded-xl bg-blue-600 p-3">
          <Dumbbell size={28} />
        </div>

        <h1 className="text-3xl font-bold">
          Gym<span className="text-blue-500">OS</span>
        </h1>

        <h2 className="mt-6 text-xl font-semibold">
          Employee Invitation
        </h2>

        <p className="mt-4 text-sm text-gray-400">
          {message}
        </p>

        {!loading && token && message.startsWith("Please log in") && (
          <div className="mt-6 space-y-3">
            <Link
              href={`/login?invite=${encodeURIComponent(token)}`}
              className="block w-full rounded-xl bg-blue-600 py-3 font-semibold hover:bg-blue-500"
            >
              Login to Accept
            </Link>

            <Link
              href={`/register?invite=${encodeURIComponent(token)}`}
              className="block w-full rounded-xl border border-white/10 py-3 font-semibold hover:bg-white/5"
            >
              Create Employee Account
            </Link>
          </div>
        )}

        {!loading && !token && (
          <Link
            href="/login"
            className="mt-6 inline-block text-blue-400 hover:text-blue-300"
          >
            Return to Login
          </Link>
        )}
      </div>
    </main>
  );
}
