"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Dumbbell,
  RefreshCw,
  UserRound,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type Member = {
  id: string;
  full_name: string;
  phone: string | null;
  membership_plan: string | null;
  membership_start: string | null;
  membership_end: string | null;
  status: string;
};

type MembershipPlan = {
  id: string;
  name: string;
  duration_days: number;
  price: number;
  is_active: boolean;
};

function getLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function calculateExpiryDate(startDate: string, duration: number) {
  if (!startDate) return "";

  const date = new Date(`${startDate}T00:00:00`);
  date.setDate(date.getDate() + duration - 1);

  return getLocalDate(date);
}

function formatDate(date: string | null) {
  if (!date) return "Not available";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function RenewMembershipContent() {
  const params = useParams();
  const router = useRouter();

  const memberId = params.id as string;

  const [member, setMember] = useState<Member | null>(null);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);

  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [startDate, setStartDate] = useState(getLocalDate(new Date()));

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();

      const [memberResult, plansResult] = await Promise.all([
        supabase
          .from("members")
          .select(
            "id, full_name, phone, membership_plan, membership_start, membership_end, status"
          )
          .eq("id", memberId)
          .eq("is_archived", false)
          .single(),

        supabase
          .from("membership_plans")
          .select("id, name, duration_days, price, is_active")
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
      ]);

      if (memberResult.error) {
        setError("Unable to load member: " + memberResult.error.message);
        setLoading(false);
        return;
      }

      if (plansResult.error) {
        setError("Unable to load plans: " + plansResult.error.message);
        setLoading(false);
        return;
      }

      setMember(memberResult.data);
      setPlans(plansResult.data || []);

      setLoading(false);
    }

    loadData();
  }, [memberId]);

  const selectedPlan = plans.find(
    (plan) => plan.id === selectedPlanId
  );

  const expiryDate = selectedPlan
    ? calculateExpiryDate(startDate, selectedPlan.duration_days)
    : "";

  async function handleRenewal() {
    if (!selectedPlanId || !startDate) {
      setError("Please select a membership plan and start date.");
      return;
    }

    setSaving(true);
    setError("");

    const supabase = createClient();

    const { error: renewalError } = await supabase.rpc(
      "renew_member_membership",
      {
        p_member_id: memberId,
        p_plan_id: selectedPlanId,
        p_start_date: startDate,
      }
    );

    if (renewalError) {
      setError("Renewal failed: " + renewalError.message);
      setSaving(false);
      return;
    }

    setSuccess(true);
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center">
        Loading membership details...
      </div>
    );
  }

  if (!member) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white p-8">
        <p>Member not found.</p>
        <Link href="/members" className="text-cyan-400 mt-4 inline-block">
          Back to Members
        </Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121216] p-8 text-center">
          <CheckCircle2 className="mx-auto text-emerald-400" size={56} />

          <h1 className="text-2xl font-bold mt-5">
            Membership Renewed!
          </h1>

          <p className="text-gray-400 mt-3">
            {member.full_name}'s membership has been successfully renewed.
          </p>

          <div className="mt-6 rounded-xl bg-white/5 p-4 text-left space-y-2">
            <p className="text-sm text-gray-400">New Plan</p>
            <p className="font-semibold">{selectedPlan?.name}</p>

            <p className="text-sm text-gray-400 mt-3">New Expiry Date</p>
            <p className="font-semibold">{formatDate(expiryDate)}</p>
          </div>

          <button
            onClick={() => router.push(`/members/${memberId}/edit`)}
            className="mt-6 w-full rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-black hover:bg-cyan-400"
          >
            View Member Details
          </button>

          <Link
            href="/members"
            className="block mt-4 text-sm text-gray-400 hover:text-white"
          >
            Back to Members
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-white p-6 md:p-10">
      <div className="max-w-4xl mx-auto">

        <Link
          href="/members"
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8"
        >
          <ArrowLeft size={18} />
          Back to Members
        </Link>

        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-cyan-500/10 p-3">
              <RefreshCw className="text-cyan-400" size={25} />
            </div>

            <div>
              <h1 className="text-3xl font-bold">
                Renew Membership
              </h1>
              <p className="text-gray-400 mt-1">
                Extend a member's gym membership.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-400">
            {error}
          </div>
        )}

        {/* Member Details */}

        <div className="rounded-2xl border border-white/10 bg-[#121216] p-6 mb-6">
          <h2 className="font-semibold text-lg mb-5">
            Member Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            <div className="flex items-center gap-3">
              <UserRound className="text-cyan-400" size={22} />
              <div>
                <p className="text-sm text-gray-400">Member Name</p>
                <p className="font-semibold">{member.full_name}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Dumbbell className="text-cyan-400" size={22} />
              <div>
                <p className="text-sm text-gray-400">Current Plan</p>
                <p className="font-semibold">
                  {member.membership_plan || "No plan"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <CalendarDays className="text-cyan-400" size={22} />
              <div>
                <p className="text-sm text-gray-400">Current Expiry</p>
                <p className="font-semibold">
                  {formatDate(member.membership_end)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <CreditCard className="text-cyan-400" size={22} />
              <div>
                <p className="text-sm text-gray-400">Current Status</p>
                <p className="font-semibold capitalize">
                  {member.status}
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Renewal Form */}

        <div className="rounded-2xl border border-white/10 bg-[#121216] p-6">
          <h2 className="text-lg font-semibold mb-6">
            New Membership Details
          </h2>

          <div className="space-y-6">

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Select Membership Plan
              </label>

              <select
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#1c1c22] px-4 py-3 text-white outline-none focus:border-cyan-400"
              >
                <option value="">Choose a plan</option>

                {plans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} — ₹
                    {Number(plan.price).toLocaleString("en-IN")} (
                    {plan.duration_days} days)
                  </option>
                ))}
              </select>

              {plans.length === 0 && (
                <p className="text-sm text-amber-400 mt-2">
                  No active membership plans found.
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-2">
                New Membership Start Date
              </label>

              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#1c1c22] px-4 py-3 text-white outline-none focus:border-cyan-400"
              />
            </div>

            {/* Preview */}

            {selectedPlan && (
              <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5">
                <h3 className="font-semibold text-cyan-400 mb-4">
                  Renewal Summary
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                  <div>
                    <p className="text-sm text-gray-400">Plan Price</p>
                    <p className="text-xl font-bold">
                      ₹{Number(selectedPlan.price).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-400">Duration</p>
                    <p className="text-xl font-bold">
                      {selectedPlan.duration_days} Days
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-400">New Expiry</p>
                    <p className="text-xl font-bold text-cyan-400">
                      {formatDate(expiryDate)}
                    </p>
                  </div>

                </div>
              </div>
            )}

            <button
              onClick={handleRenewal}
              disabled={saving || !selectedPlanId || !startDate}
              className="w-full rounded-xl bg-cyan-500 px-5 py-4 font-bold text-black transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Processing Renewal..." : "Confirm Membership Renewal"}
            </button>

          </div>
        </div>

      </div>
    </div>
  );
}
export default function RenewMembershipPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center">
          Loading renewal page...
        </div>
      }
    >
      <RenewMembershipContent />
    </Suspense>
  );
}