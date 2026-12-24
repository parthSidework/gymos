"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  CalendarDays,
  CreditCard,
  History,
  RefreshCw,
  Edit,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Member = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string;
  membership_plan: string;
  membership_start: string | null;
  membership_end: string | null;
  status: string;
  created_at: string;
  notes: string | null;
};

function MemberDetailsContent() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();

  const memberId = params.id as string;

  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMember = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (gymError || !gymUser) {
        setError("Gym access could not be verified.");
        return;
      }

      const { data, error: memberError } = await supabase
        .from("members")
        .select("*")
        .eq("id", memberId)
        .eq("gym_id", gymUser.gym_id)
        .maybeSingle();

      if (memberError || !data) {
        setError("Member not found or you do not have access.");
        return;
      }

      setMember(data as Member);
    } catch {
      setError("Something went wrong while loading member details.");
    } finally {
      setLoading(false);
    }
  }, [memberId, router, supabase]);

  useEffect(() => {
    fetchMember();
  }, [fetchMember]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (error || !member) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080b12] px-4 text-white">
        <div className="max-w-md rounded-2xl border border-white/10 bg-[#111722] p-8 text-center">
          <AlertCircle className="mx-auto mb-4 text-red-400" size={36} />
          <h1 className="text-xl font-bold">Member Not Found</h1>
          <p className="mt-3 text-sm text-gray-400">
            {error || "Unable to load this member."}
          </p>
          <Link
            href="/members"
            className="mt-6 inline-flex rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-500"
          >
            Back to Members
          </Link>
        </div>
      </div>
    );
  }

  const formatDate = (value: string | null) => {
    if (!value) return "Not available";

    return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  return (
    <div className="min-h-screen bg-[#080b12] px-4 py-8 text-white md:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/members"
          className="mb-8 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Members
        </Link>

        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
              <User size={24} />
            </div>
            <h1 className="text-3xl font-bold">{member.full_name}</h1>
            <p className="mt-2 text-sm text-gray-400">
              Member profile and membership information
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/members/${member.id}/edit?id=${member.id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-4 py-2.5 text-sm hover:border-cyan-500/40"
            >
              <Edit size={16} />
              Edit
            </Link>

            <Link
              href={`/members/${member.id}/renew`}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold hover:bg-cyan-500"
            >
              <RefreshCw size={16} />
              Renew
            </Link>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h2 className="mb-6 text-lg font-semibold">Personal Information</h2>

            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <User className="mt-1 text-cyan-400" size={18} />
                <div>
                  <p className="text-xs text-gray-500">Full Name</p>
                  <p className="mt-1 font-medium">{member.full_name}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-1 text-cyan-400" size={18} />
                <div>
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="mt-1 font-medium">{member.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-1 text-cyan-400" size={18} />
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="mt-1 font-medium">
                    {member.email || "Not provided"}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h2 className="mb-6 text-lg font-semibold">
              Membership Information
            </h2>

            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <CreditCard className="mt-1 text-cyan-400" size={18} />
                <div>
                  <p className="text-xs text-gray-500">Membership Plan</p>
                  <p className="mt-1 font-medium">
                    {member.membership_plan}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarDays className="mt-1 text-cyan-400" size={18} />
                <div>
                  <p className="text-xs text-gray-500">Start Date</p>
                  <p className="mt-1 font-medium">
                    {formatDate(member.membership_start)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarDays className="mt-1 text-cyan-400" size={18} />
                <div>
                  <p className="text-xs text-gray-500">Expiry Date</p>
                  <p className="mt-1 font-medium">
                    {formatDate(member.membership_end)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-500">Member Status</p>
                <span className="mt-2 inline-flex rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                  {member.status}
                </span>
              </div>
            </div>
          </section>
        </div>

        {member.notes && (
          <section className="mt-5 rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h2 className="mb-3 font-semibold">Notes</h2>
            <p className="whitespace-pre-wrap text-sm text-gray-400">
              {member.notes}
            </p>
          </section>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Link
            href={`/members/${member.id}/history`}
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#111722] p-5 transition hover:border-purple-500/40"
          >
            <History className="text-purple-400" size={22} />
            <div>
              <p className="font-semibold">Membership History</p>
              <p className="mt-1 text-xs text-gray-500">
                View previous memberships
              </p>
            </div>
          </Link>

          <Link
            href={`/members/${member.id}/payments`}
            className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#111722] p-5 transition hover:border-green-500/40"
          >
            <CreditCard className="text-green-400" size={22} />
            <div>
              <p className="font-semibold">Payment History</p>
              <p className="mt-1 text-xs text-gray-500">
                View member payments
              </p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function MemberDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-white">
          <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
        </div>
      }
    >
      <MemberDetailsContent />
    </Suspense>
  );
}