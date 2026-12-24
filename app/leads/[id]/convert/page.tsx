"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  UserPlus,
  CalendarDays,
  CreditCard,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Lead = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string;
  status: string;
  converted_member_id: string | null;
};

type Plan = {
  id: string;
  name: string;
  duration_days: number;
  price: number;
};

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function ConvertLeadContent() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();

  const leadId = params.id as string;

  const [lead, setLead] = useState<Lead | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [planId, setPlanId] = useState("");
  const [membershipStart, setMembershipStart] = useState(getLocalDate());

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchData = useCallback(async () => {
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
        .select("gym_id, role")
        .eq("user_id", user.id)
        .in("role", ["owner", "admin"])
        .limit(1)
        .maybeSingle();

      if (gymError || !gymUser) {
        setError("Only gym owners and admins can convert leads.");
        return;
      }

      const { data: leadData, error: leadError } = await supabase
        .from("leads")
        .select(
          "id, full_name, email, phone, status, converted_member_id"
        )
        .eq("id", leadId)
        .eq("gym_id", gymUser.gym_id)
        .maybeSingle();

      if (leadError || !leadData) {
        setError("Lead not found or you do not have access.");
        return;
      }

      setLead(leadData);

      if (
        leadData.status === "converted" ||
        leadData.converted_member_id
      ) {
        setError("This lead has already been converted.");
        return;
      }

      if (leadData.status === "lost") {
        setError("A lost lead cannot be converted.");
        return;
      }

      const { data: planData, error: planError } = await supabase
        .from("membership_plans")
        .select("id, name, duration_days, price")
        .eq("gym_id", gymUser.gym_id)
        .eq("is_active", true)
        .order("price", { ascending: true });

      if (planError) {
        setError(planError.message);
        return;
      }

      setPlans(planData || []);

      if (planData?.length) {
        setPlanId(planData[0].id);
      }
    } catch {
      setError("Something went wrong while loading conversion details.");
    } finally {
      setLoading(false);
    }
  }, [leadId, router, supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const selectedPlan = plans.find((plan) => plan.id === planId);

  const membershipEnd = selectedPlan && membershipStart
    ? (() => {
        const date = new Date(`${membershipStart}T00:00:00`);
        date.setDate(date.getDate() + selectedPlan.duration_days - 1);

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
      })()
    : "";

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!lead || !planId || !membershipStart) {
      setError("Please select a membership plan and start date.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const { data: memberId, error: conversionError } =
        await supabase.rpc("convert_lead_to_member", {
          p_lead_id: lead.id,
          p_plan_id: planId,
          p_membership_start: membershipStart,
        });

      if (conversionError) {
        throw conversionError;
      }

      if (!memberId) {
        throw new Error("Conversion completed without returning a member ID.");
      }

      setSuccess("Lead successfully converted into a member!");

      setTimeout(() => {
        router.push(`/leads/${lead.id}`);
        router.refresh();
      }, 1200);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to convert this lead.";

      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080b12] px-4 py-8 text-white md:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href={lead ? `/leads/${lead.id}` : "/leads"}
          className="mb-8 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Lead
        </Link>

        <div className="mb-8">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-green-500/20 bg-green-500/10 text-green-400">
            <UserPlus size={24} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Convert Lead to Member
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Register this lead as a gym member and activate their membership.
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-300">
            <CheckCircle2 size={19} />
            {success}
          </div>
        )}

        {lead && lead.status !== "converted" && !lead.converted_member_id && lead.status !== "lost" && (
          <form onSubmit={handleConvert} className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#111722] p-6">
              <h2 className="mb-5 text-lg font-semibold">
                Lead Information
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Full Name</p>
                  <p className="mt-1 font-medium">{lead.full_name}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="mt-1 font-medium">{lead.phone}</p>
                </div>

                <div className="sm:col-span-2">
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="mt-1 font-medium">
                    {lead.email || "Not provided"}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111722] p-6">
              <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold">
                <CreditCard size={19} className="text-cyan-400" />
                Membership Details
              </h2>

              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Membership Plan *
                  </label>

                  <select
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/10 bg-[#080b12] px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
                  >
                    <option value="">Select a plan</option>

                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} — ₹{Number(plan.price).toLocaleString("en-IN")} ({plan.duration_days} days)
                      </option>
                    ))}
                  </select>

                  {plans.length === 0 && (
                    <p className="mt-2 text-sm text-amber-400">
                      No active membership plans found. Create an active plan before converting this lead.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Membership Start Date *
                  </label>

                  <input
                    type="date"
                    value={membershipStart}
                    onChange={(e) => setMembershipStart(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/10 bg-[#080b12] px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
                  />
                </div>

                {selectedPlan && membershipEnd && (
                  <div className="grid gap-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-gray-500">Plan</p>
                      <p className="mt-1 text-sm font-semibold">
                        {selectedPlan.name}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Duration</p>
                      <p className="mt-1 text-sm font-semibold">
                        {selectedPlan.duration_days} days
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Plan Price</p>
                      <p className="mt-1 text-sm font-semibold text-cyan-300">
                        ₹{Number(selectedPlan.price).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div className="sm:col-span-3">
                      <p className="text-xs text-gray-500">
                        Calculated Membership End Date
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
                        <CalendarDays size={16} className="text-cyan-400" />
                        {membershipEnd}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200">
              Converting this lead creates a member and an active membership.
              It does not automatically record a payment.
            </div>

            <button
              type="submit"
              disabled={submitting || plans.length === 0 || !planId || !membershipStart}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3.5 font-semibold text-white transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <UserPlus size={18} />
                  Convert to Member
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ConvertLeadPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-white">
          <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
        </div>
      }
    >
      <ConvertLeadContent />
    </Suspense>
  );
}