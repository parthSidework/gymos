"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAnalyticsEntitlements } from "@/lib/saas/use-analytics-entitlements";
import {
  ArrowLeft,
  Users,
  UserCheck,
  UserX,
  TrendingUp,
  CalendarClock,
  Target,
  Loader2,
  AlertCircle,
  RefreshCw,
  BarChart3,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Lead = {
  id: string;
  full_name: string;
  source: string;
  status: string;
  next_follow_up_at: string | null;
  converted_at: string | null;
  created_at: string;
};

const sourceLabels: Record<string, string> = {
  walk_in: "Walk-in",
  website: "Website",
  referral: "Referral",
  social_media: "Social Media",
  phone_call: "Phone Call",
  advertisement: "Advertisement",
  other: "Other",
};

const statusLabels: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  follow_up: "Follow-up",
  visit_scheduled: "Visit Scheduled",
  trial: "Trial",
  converted: "Converted",
  lost: "Lost",
};

const pipelineStatuses = [
  "new",
  "contacted",
  "follow_up",
  "visit_scheduled",
  "trial",
];

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function CRMAnalyticsContent() {
  const router = useRouter();
  const {
  analytics: analyticsAccess,
  loading: entitlementsLoading,
  error: entitlementsError,
} = useAnalyticsEntitlements();
  const supabase = createClient();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [todayValue, setTodayValue] = useState<Date | null>(null);

  const fetchAnalytics = useCallback(async () => {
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

      const { data: gymUsers, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", user.id)
        .in("role", ["owner", "admin"]);

      if (gymError || !gymUsers?.length) {
        setError("CRM analytics are available only to gym owners and admins.");
        return;
      }

      if (gymUsers.length !== 1) {
        setError(
          "Multiple gym memberships were found. Please select a gym context before viewing analytics."
        );
        return;
      }

      const gymId = gymUsers[0].gym_id;

      const { data, error: leadsError } = await supabase
        .from("leads")
        .select(
          "id, full_name, source, status, next_follow_up_at, converted_at, created_at"
        )
        .eq("gym_id", gymId)
        .order("created_at", { ascending: false });

      if (leadsError) {
        throw leadsError;
      }

      setLeads((data || []) as Lead[]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load CRM analytics."
      );
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  useEffect(() => {
  if (entitlementsLoading) return;

  if (entitlementsError) {
    setError(entitlementsError);
    setLoading(false);
    return;
  }

  fetchAnalytics();
}, [fetchAnalytics, entitlementsLoading, entitlementsError]);

  useEffect(() => {
  setTodayValue(startOfDay(new Date()));
}, []);

  const today = todayValue ?? new Date(0);

  const total = leads.length;
  const converted = leads.filter((l) => l.status === "converted").length;
  const lost = leads.filter((l) => l.status === "lost").length;
  const active = leads.filter((l) =>
    pipelineStatuses.includes(l.status)
  ).length;

  const conversionRate =
    total > 0 ? (converted / total) * 100 : 0;

  const newLeads = leads.filter((l) => {
    const created = new Date(l.created_at);
    return (
      created.getMonth() === today.getMonth() &&
      created.getFullYear() === today.getFullYear()
    );
  }).length;

  const pendingFollowUps = leads.filter((l) => {
    if (!l.next_follow_up_at) return false;
    if (["converted", "lost"].includes(l.status)) return false;

    return startOfDay(new Date(l.next_follow_up_at)) <= today;
  });

  const upcomingFollowUps = leads.filter((l) => {
    if (!l.next_follow_up_at) return false;
    if (["converted", "lost"].includes(l.status)) return false;

    const followUp = startOfDay(new Date(l.next_follow_up_at));
    const difference =
      (followUp.getTime() - today.getTime()) / 86400000;

    return difference > 0 && difference <= 7;
  });

  const statusCounts = pipelineStatuses.map((status) => ({
    status,
    count: leads.filter((l) => l.status === status).length,
  }));

  const sourceCounts = Object.keys(sourceLabels)
    .map((source) => ({
      source,
      label: sourceLabels[source],
      count: leads.filter((l) => l.source === source).length,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const monthlyData = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      today.getFullYear(),
      today.getMonth() - (5 - index),
      1
    );

    const count = leads.filter((lead) => {
      const created = new Date(lead.created_at);

      return (
        created.getMonth() === date.getMonth() &&
        created.getFullYear() === date.getFullYear()
      );
    }).length;

    return {
      label: date.toLocaleDateString("en-IN", { month: "short" }),
      count,
    };
  });

  const maxMonthly = Math.max(
    ...monthlyData.map((item) => item.count),
    1
  );

  const maxSource = Math.max(
    ...sourceCounts.map((item) => item.count),
    1
  );

  const maxPipeline = Math.max(
    ...statusCounts.map((item) => item.count),
    1
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080b12] px-4 py-8 text-white md:px-8">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/leads"
              className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to Leads
            </Link>

            <h1 className="text-3xl font-bold">
              CRM Analytics
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Lead acquisition, conversion and follow-up performance.
            </p>
          </div>

          <button
            onClick={fetchAnalytics}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-4 py-2.5 text-sm hover:border-cyan-500/40"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertCircle size={19} />
            {error}
          </div>
        )}
        {!analyticsAccess.advanced && (
  <div className="rounded-2xl border border-cyan-500/20 bg-[#111722] p-5">
    <h3 className="text-lg font-semibold text-white">
      Unlock Advanced CRM Analytics
    </h3>
    <p className="mt-2 text-sm text-gray-400">
      Upgrade to Professional to access lead-source analysis and
      monthly lead acquisition trends.
    </p>
  </div>
)}

        {!error && (
          <>
            {/* Main Statistics */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

              {[
                {
                  label: "Total Leads",
                  value: total,
                  icon: Users,
                  color: "text-cyan-400",
                },
                {
                  label: "New This Month",
                  value: newLeads,
                  icon: TrendingUp,
                  color: "text-blue-400",
                },
                {
                  label: "Converted Leads",
                  value: converted,
                  icon: UserCheck,
                  color: "text-green-400",
                },
                {
                  label: "Lost Leads",
                  value: lost,
                  icon: UserX,
                  color: "text-red-400",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/10 bg-[#111722] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-400">
                        {item.label}
                      </p>
                      <Icon size={21} className={item.color} />
                    </div>

                    <p className="mt-4 text-3xl font-bold">
                      {item.value}
                    </p>
                  </div>
                );
              })}

            </div>

            {/* Conversion and Follow-ups */}

            <div className="mt-5 grid gap-4 md:grid-cols-3">

              <div className="rounded-2xl border border-white/10 bg-[#111722] p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">
                    Conversion Rate
                  </p>
                  <Target className="text-green-400" size={22} />
                </div>

                <p className="mt-4 text-4xl font-bold text-green-400">
                  {conversionRate.toFixed(1)}%
                </p>

                <p className="mt-2 text-xs text-gray-500">
                  Converted leads ÷ all leads
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111722] p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">
                    Active Pipeline
                  </p>
                  <BarChart3 className="text-cyan-400" size={22} />
                </div>

                <p className="mt-4 text-4xl font-bold">
                  {active}
                </p>

                <p className="mt-2 text-xs text-gray-500">
                  Leads currently being handled
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111722] p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">
                    Pending Follow-ups
                  </p>
                  <CalendarClock className="text-amber-400" size={22} />
                </div>

                <p className="mt-4 text-4xl font-bold text-amber-400">
                  {pendingFollowUps.length}
                </p>

                <p className="mt-2 text-xs text-gray-500">
                  Due today or overdue
                </p>
              </div>

            </div>

            {/* Pipeline */}

            <div className="mt-5 grid gap-5 lg:grid-cols-2">

              <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
                <h2 className="mb-6 text-lg font-semibold">
                  Lead Pipeline
                </h2>

                <div className="space-y-5">
                  {statusCounts.map((item) => (
                    <div key={item.status}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-gray-300">
                          {statusLabels[item.status]}
                        </span>
                        <span className="font-semibold">
                          {item.count}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full bg-cyan-500"
                          style={{
                            width: `${(item.count / maxPipeline) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

{analyticsAccess.advanced && (
  <>
              {/* Lead Sources */}

              <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
                <h2 className="mb-6 text-lg font-semibold">
                  Leads by Source
                </h2>

                {sourceCounts.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No lead source data available.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {sourceCounts.map((item) => (
                      <div key={item.source}>
                        <div className="mb-2 flex justify-between text-sm">
                          <span className="text-gray-300">
                            {item.label}
                          </span>
                          <span className="font-semibold">
                            {item.count}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-white/5">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{
                              width: `${(item.count / maxSource) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
               </>
)}

            </div>

{analyticsAccess.advanced && (
  <>
            {/* Monthly Acquisition */}

            <section className="mt-5 rounded-2xl border border-white/10 bg-[#111722] p-6">
              <h2 className="mb-2 text-lg font-semibold">
                Monthly Lead Acquisition
              </h2>

              <p className="mb-8 text-xs text-gray-500">
                New leads created over the last six months.
              </p>

              <div className="flex h-52 items-end justify-around gap-3">
                {monthlyData.map((item, index) => (
                  <div
                    key={`${item.label}-${index}`}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="text-xs text-gray-400">
                      {item.count}
                    </span>

                    <div className="flex h-36 w-full items-end justify-center">
                      <div
                        className="w-full max-w-16 rounded-t-lg bg-cyan-500 transition-all"
                        style={{
                          height: `${Math.max(
                            (item.count / maxMonthly) * 100,
                            item.count > 0 ? 4 : 0
                          )}%`,
                        }}
                      />
                    </div>

                    <span className="text-xs text-gray-400">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </section>
</>
)}

            {/* Follow-up Overview */}

            <section className="mt-5 rounded-2xl border border-white/10 bg-[#111722] p-6">
              <h2 className="mb-5 text-lg font-semibold">
                Follow-up Overview
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">
                  <p className="text-sm text-gray-400">
                    Due Today or Overdue
                  </p>
                  <p className="mt-3 text-3xl font-bold text-red-400">
                    {pendingFollowUps.length}
                  </p>
                </div>

                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5">
                  <p className="text-sm text-gray-400">
                    Upcoming in Next 7 Days
                  </p>
                  <p className="mt-3 text-3xl font-bold text-cyan-400">
                    {upcomingFollowUps.length}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <Link
                  href="/leads"
                  className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold hover:bg-cyan-500"
                >
                  Manage Leads
                </Link>
              </div>
            </section>

          </>
        )}
      </div>
    </div>
  );
}

export default function CRMAnalyticsPage() {
  return <CRMAnalyticsContent />;
}