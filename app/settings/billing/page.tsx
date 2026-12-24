"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  Receipt,
  Users,
  Dumbbell,
  UserCog,
  ShieldCheck,
  AlertCircle,
  Clock,
  CheckCircle2,
  Lock,
  RefreshCw,
  FileText,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type BillingPayload = {
  subscription: any;
  plan: any;
  invoices: any[];
  transactions: any[];
  subscriptionHistory: any[];
  billingEnabled: boolean;
};

type EntitlementPayload = {
  billingEnabled: boolean;
  grandfathered: boolean;
  subscriptionStatus: string;
  readOnly: boolean;
  accessAllowed: boolean;
  plan: any;
  limits: Record<string, number>;
  usage: Record<string, number>;
  features: Record<string, any>;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  gracePeriodEndsAt: string | null;
};

type Plan = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  monthly_price_paise: number | null;
  yearly_price_paise: number | null;
  currency: string;
  limits: Record<string, number>;
  features: Record<string, any>;
  trial_days: number;
  is_active: boolean;
};

const formatINR = (paise: number | null | undefined) => {
  if (paise === null || paise === undefined) return "Custom";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
};

const formatDate = (value: string | null | undefined) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

const statusStyle = (status: string) => {
  switch (status?.toLowerCase()) {
    case "active":
    case "paid":
    case "captured":
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";
    case "trialing":
    case "created":
    case "issued":
      return "border-blue-500/20 bg-blue-500/10 text-blue-400";
    case "past_due":
    case "overdue":
    case "authorized":
      return "border-amber-500/20 bg-amber-500/10 text-amber-400";
    case "paused":
    case "cancelled":
    case "expired":
    case "failed":
    case "refunded":
      return "border-red-500/20 bg-red-500/10 text-red-400";
    default:
      return "border-gray-500/20 bg-gray-500/10 text-gray-400";
  }
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${statusStyle(status)}`}
    >
      {(status || "unknown").replaceAll("_", " ")}
    </span>
  );
}

function Section({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description?: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[#111A28] p-5 shadow-xl shadow-black/10 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-xl border border-blue-500/15 bg-blue-500/10 p-2.5 text-blue-400">
          <Icon size={19} />
        </div>
        <div>
          <h2 className="text-base font-bold text-white">{title}</h2>
          {description && (
            <p className="mt-1 text-xs text-gray-500">{description}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

function UsageMeter({
  label,
  icon: Icon,
  used,
  limit,
}: {
  label: string;
  icon: React.ElementType;
  used: number;
  limit: number;
}) {
  const unlimited = limit === -1;
  const percentage = unlimited
    ? 0
    : limit > 0
      ? Math.min(100, (used / limit) * 100)
      : used > 0
        ? 100
        : 0;

  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#0C1420] p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Icon size={17} className="text-blue-400" />
          <span className="text-sm font-semibold text-gray-200">{label}</span>
        </div>
        <span className="text-sm font-bold text-white">
          {used} / {unlimited ? "Unlimited" : limit}
        </span>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all"
          style={{ width: `${unlimited ? 0 : percentage}%` }}
        />
      </div>

      <p className="mt-2 text-[11px] text-gray-500">
        {unlimited
          ? "No plan limit"
          : `${Math.max(0, limit - used)} remaining`}
      </p>
    </div>
  );
}

export default function BillingPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [billing, setBilling] = useState<BillingPayload | null>(null);
  const [entitlements, setEntitlements] =
    useState<EntitlementPayload | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [yearly, setYearly] = useState(false);

  async function loadBilling() {
    setRefreshing(true);
    setError("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: gymUser, error: gymUserError } = await supabase
        .from("gym_users")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (gymUserError || !gymUser) {
        throw new Error("Unable to verify your gym account.");
      }

      if (gymUser.role !== "owner") {
        router.replace("/dashboard");
        return;
      }

      const [subscriptionResponse, entitlementResponse, plansResponse] =
        await Promise.all([
          fetch("/api/saas/subscription", { cache: "no-store" }),
          fetch("/api/saas/entitlements", { cache: "no-store" }),
          fetch("/api/saas/plans", { cache: "no-store" }),
        ]);

      const [subscriptionData, entitlementData, plansData] =
        await Promise.all([
          subscriptionResponse.json(),
          entitlementResponse.json(),
          plansResponse.json(),
        ]);

      if (!subscriptionResponse.ok) {
        throw new Error(
          subscriptionData.error || "Unable to load subscription details."
        );
      }

      if (!entitlementResponse.ok) {
        throw new Error(
          entitlementData.error || "Unable to load resource usage."
        );
      }

      if (!plansResponse.ok) {
        throw new Error(plansData.error || "Unable to load plan information.");
      }

      setBilling(subscriptionData);
      setEntitlements(entitlementData);
      setPlans(plansData.plans ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load billing details."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadBilling();
  }, []);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080D16]">
        <div className="flex items-center gap-3 text-sm text-gray-400">
          <RefreshCw size={18} className="animate-spin text-blue-400" />
          Loading billing information...
        </div>
      </main>
    );
  }

  if (error && !billing) {
    return (
      <main className="min-h-screen bg-[#080D16] p-5 text-white sm:p-8">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
          <AlertCircle className="mb-3 text-red-400" size={24} />
          <h1 className="text-lg font-bold">Billing information unavailable</h1>
          <p className="mt-2 text-sm text-gray-400">{error}</p>
          <button
            onClick={() => loadBilling()}
            className="mt-5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Try again
          </button>
          <button
            onClick={() => router.push("/dashboard")}
            className="ml-3 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300"
          >
            Dashboard
          </button>
        </div>
      </main>
    );
  }

  const subscription = billing?.subscription;
  const currentPlan = billing?.plan;
  const invoices = billing?.invoices ?? [];
  const transactions = billing?.transactions ?? [];
  const usage = entitlements?.usage ?? {};
  const limits = entitlements?.limits ?? {};
  const features = entitlements?.features ?? {};

  const subscriptionStatus =
    subscription?.status ??
    entitlements?.subscriptionStatus ??
    "grandfathered";

  const billingReady =
    billing?.billingEnabled === true &&
    entitlements?.billingEnabled === true;

  return (
    <main className="min-h-screen bg-[#080D16] px-4 py-6 text-white sm:px-7 sm:py-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <button
              onClick={() => router.push("/dashboard")}
              className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-gray-500 transition hover:text-blue-400"
            >
              <ArrowLeft size={15} />
              Back to dashboard
            </button>

            <div className="flex items-center gap-3">
              <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-3 text-blue-400">
                <CreditCard size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                  Billing & Subscription
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Manage your GymOS SaaS subscription and usage.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={loadBilling}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:border-blue-500/30 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-300">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <div className="mb-7 flex flex-col gap-3 rounded-2xl border border-blue-500/20 bg-gradient-to-r from-blue-950/50 to-[#111A28] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400">
              <Lock size={20} />
            </div>
            <div>
              <h2 className="font-bold text-white">
                {billingReady ? "Billing is enabled" : "Billing activation pending"}
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-gray-400">
                {billingReady
                  ? "Subscription controls will become available as the purchase and payment workflows are released."
                  : "GymOS billing is currently in preparation. Purchases, renewals and plan changes are not available yet. Your existing gym operations remain unaffected."}
              </p>
            </div>
          </div>
          <span className="w-fit shrink-0 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            {billingReady ? "Gateway rollout pending" : "Not activated"}
          </span>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
          <Section
            title="Current subscription"
            description="Your GymOS subscription status and billing period."
            icon={ShieldCheck}
          >
            {subscription ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-2xl font-black text-white">
                      {currentPlan?.name ?? "GymOS Plan"}
                    </p>
                    <p className="mt-1 text-xs capitalize text-gray-500">
                      {subscription.billing_interval ?? "—"} billing
                    </p>
                  </div>
                  <StatusBadge status={subscription.status} />
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/[0.06] bg-[#0C1420] p-4">
                    <p className="text-xs text-gray-500">Subscription started</p>
                    <p className="mt-2 text-sm font-bold text-gray-200">
                      {formatDate(subscription.started_at ?? subscription.created_at)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-[#0C1420] p-4">
                    <p className="text-xs text-gray-500">
                      {subscription.status === "trialing"
                        ? "Trial ends"
                        : "Current period ends"}
                    </p>
                    <p className="mt-2 text-sm font-bold text-gray-200">
                      {formatDate(
                        subscription.trial_ends_at ??
                        subscription.current_period_end
                      )}
                    </p>
                  </div>
                </div>

                {subscription.status === "trialing" && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-blue-500/15 bg-blue-500/5 p-3 text-sm text-blue-300">
                    <Clock size={17} />
                    {subscription.trial_days_remaining ?? 0} trial days remaining
                  </div>
                )}

                {subscription.status === "past_due" && (
                  <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-300">
                    Grace period ends: {formatDate(subscription.grace_period_ends_at)}
                  </div>
                )}

                {subscription.status === "paused" && (
                  <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-300">
                    This subscription is paused. GymOS subscription controls are not available yet.
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#0C1420] p-6 text-center">
                <CreditCard className="mx-auto mb-3 text-gray-600" size={27} />
                <p className="font-semibold text-gray-200">No subscription yet</p>
                <p className="mt-2 text-xs leading-5 text-gray-500">
                  No GymOS SaaS subscription or launch trial has been initialized for this gym.
                </p>
              </div>
            )}
          </Section>

          <Section
            title="Account access"
            description="Current access determined by your GymOS entitlement status."
            icon={ShieldCheck}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-gray-400">Subscription status</span>
                <StatusBadge status={subscriptionStatus} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-gray-400">Access</span>
                <span className="text-sm font-semibold text-emerald-400">
                  {entitlements?.accessAllowed ? "Allowed" : "Restricted"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-gray-400">Read-only mode</span>
                <span className="text-sm font-semibold text-gray-200">
                  {entitlements?.readOnly ? "Yes" : "No"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-gray-400">Plan access</span>
                <span className="text-sm font-semibold text-gray-200">
                  {entitlements?.grandfathered ? "Grandfathered" : currentPlan?.name ?? "Unassigned"}
                </span>
              </div>
              <div className="border-t border-white/[0.07] pt-4">
                <p className="text-xs leading-5 text-gray-500">
                  {entitlements?.grandfathered
                    ? "This gym has no GymOS subscription record and currently retains grandfathered access."
                    : "Feature access and resource limits are evaluated by GymOS subscription entitlements."}
                </p>
              </div>
            </div>
          </Section>
        </div>

        <div className="mt-6">
          <Section
            title="Resource usage"
            description="Current resource consumption compared with your assigned plan limits."
            icon={Users}
          >
            <div className="grid gap-4 md:grid-cols-3">
              <UsageMeter
                label="Active members"
                icon={Users}
                used={Number(usage.members ?? 0)}
                limit={Number(limits.members ?? -1)}
              />
              <UsageMeter
                label="Trainers"
                icon={Dumbbell}
                used={Number(usage.trainers ?? 0)}
                limit={Number(limits.trainers ?? -1)}
              />
              <UsageMeter
                label="Staff"
                icon={UserCog}
                used={Number(usage.staff ?? 0)}
                limit={Number(limits.staff ?? -1)}
              />
            </div>
            <p className="mt-4 text-[11px] leading-5 text-gray-500">
              Archived members are excluded from active member usage. Unlimited resources are shown without a usage cap.
            </p>
          </Section>
        </div>

        <div className="mt-6">
          <Section
            title="Plan comparison"
            description="GymOS subscription plans and configured pricing."
            icon={Zap}
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <p className="text-xs text-gray-500">Prices shown in INR</p>
              <div className="flex rounded-xl border border-white/10 bg-[#0C1420] p-1">
                <button
                  onClick={() => setYearly(false)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${!yearly ? "bg-blue-600 text-white" : "text-gray-400"}`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setYearly(true)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${yearly ? "bg-blue-600 text-white" : "text-gray-400"}`}
                >
                  Yearly
                </button>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              {plans.map((plan) => {
                const price = yearly
                  ? plan.yearly_price_paise
                  : plan.monthly_price_paise;

                const planLimits = plan.limits ?? {};
                const planFeatures = plan.features ?? {};
                const isCurrent = currentPlan?.id === plan.id;

                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl border p-5 ${
                      isCurrent
                        ? "border-blue-500/40 bg-blue-500/[0.06]"
                        : "border-white/[0.07] bg-[#0C1420]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-black text-white">{plan.name}</h3>
                      {isCurrent && (
                        <span className="rounded-full bg-blue-500/15 px-2.5 py-1 text-[10px] font-bold text-blue-300">
                          CURRENT
                        </span>
                      )}
                    </div>

                    <p className="mt-2 min-h-10 text-xs leading-5 text-gray-500">
                      {plan.description || "GymOS subscription plan"}
                    </p>

                    <div className="mt-4">
                      <p className="text-2xl font-black text-white">
                        {formatINR(price)}
                      </p>
                      {price !== null && (
                        <p className="mt-1 text-[11px] text-gray-500">
                          per {yearly ? "year" : "month"}, before applicable taxes
                        </p>
                      )}
                    </div>

                    <div className="my-5 space-y-3 border-t border-white/[0.07] pt-5">
                      {[
                        ["Members", planLimits.members],
                        ["Trainers", planLimits.trainers],
                        ["Staff", planLimits.staff],
                      ].map(([label, value]) => (
                        <div key={String(label)} className="flex justify-between gap-2 text-xs">
                          <span className="text-gray-400">{label}</span>
                          <span className="font-semibold text-gray-200">
                            {value === -1 ? "Unlimited" : value ?? "—"}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2.5">
                      {[
                        ["AI Assistant", planFeatures.ai_assistant],
                        ["Business Analytics", planFeatures.business_analytics],
                        ["Attendance QR", planFeatures.attendance_qr],
                        ["Payment Management", planFeatures.payment_management],
                        ["Priority Support", planFeatures.priority_support],
                      ].map(([label, value]) => (
                        <div key={String(label)} className="flex items-center gap-2 text-xs">
                          {value && value !== false ? (
                            <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
                          ) : (
                            <AlertCircle size={14} className="shrink-0 text-gray-600" />
                          )}
                          <span className="text-gray-400">
                            {label}: {typeof value === "boolean" ? (value ? "Included" : "Not included") : value ?? "—"}
                          </span>
                        </div>
                      ))}
                    </div>

                    <button
                      disabled
                      className="mt-6 w-full cursor-not-allowed rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs font-bold text-gray-500"
                    >
                      {plan.is_active ? "Purchases coming soon" : "Not available yet"}
                    </button>
                  </div>
                );
              })}
            </div>

            <p className="mt-5 text-[11px] leading-5 text-gray-500">
              Plan availability and checkout are controlled centrally. Prices and features shown here are informational; no subscription purchase is currently available.
            </p>
          </Section>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <Section
            title="Invoice history"
            description="GymOS SaaS invoices. These are separate from your gym members' payment receipts."
            icon={Receipt}
          >
            {invoices.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-gray-500">
                No GymOS invoices have been generated yet.
              </p>
            ) : (
              <div className="space-y-3">
                {invoices.map((invoice: any) => (
                  <div
                    key={invoice.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0C1420] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3">
                      <FileText size={18} className="mt-0.5 shrink-0 text-blue-400" />
                      <div>
                        <p className="text-sm font-semibold text-gray-200">
                          {invoice.invoice_number}
                        </p>
                        <p className="mt-1 text-[11px] text-gray-500">
                          Issued {formatDate(invoice.issued_at ?? invoice.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="text-right">
                        <p className="text-sm font-bold text-white">
                          {formatINR(invoice.total_paise)}
                        </p>
                        <div className="mt-1">
                          <StatusBadge status={invoice.status} />
                        </div>
                      </div>
                      {invoice.invoice_pdf_url && (
                        <a
                          href={invoice.invoice_pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-white/10 p-2 text-gray-400 hover:text-white"
                          aria-label="View invoice"
                        >
                          <FileText size={16} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section
            title="Payment history"
            description="Recorded GymOS subscription payment transactions."
            icon={CreditCard}
          >
            {transactions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-gray-500">
                No GymOS subscription payments have been recorded.
              </p>
            ) : (
              <div className="space-y-3">
                {transactions.map((transaction: any) => (
                  <div
                    key={transaction.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0C1420] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-200">
                        {transaction.payment_method
                          ? transaction.payment_method.toUpperCase()
                          : "Payment transaction"}
                      </p>
                      <p className="mt-1 text-[11px] text-gray-500">
                        {formatDate(transaction.paid_at ?? transaction.created_at)}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-sm font-bold text-white">
                        {formatINR(transaction.amount_paise)}
                      </p>
                      <div className="mt-1">
                        <StatusBadge status={transaction.status} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>

        <footer className="mt-8 border-t border-white/[0.06] py-5 text-center text-[11px] text-gray-600">
          GymOS SaaS Billing · Subscription payments are separate from gym member payments.
        </footer>
      </div>
    </main>
  );
}
