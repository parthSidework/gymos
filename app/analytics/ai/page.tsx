"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Activity,
  Zap,
  Coins,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Loader2,
  Sparkles,
  BrainCircuit,
  CalendarDays,
} from "lucide-react";

type Range = 7 | 30 | 90;

type UsageMetrics = {
  requests: number;
  inputTokens: number;
  outputTokens: number;
};

type DailyUsage = UsageMetrics & {
  date: string;
};

type AnalyticsData = {
  success: boolean;
  range: number;
  summary: {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    rateLimitedRequests: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    totalTokens: number;
    averageLatencyMs: number;
    recordedCostUsd: number;
    costTrackingAvailable: boolean;
  };
  providers: Array<UsageMetrics & { provider: string }>;
  features: Array<UsageMetrics & { feature: string }>;
  dailyUsage: DailyUsage[];
};

const cardStyle =
  "rounded-2xl border border-white/[0.07] bg-[#111722] p-5";

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN").format(value);
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function formatFeature(feature: string) {
  const labels: Record<string, string> = {
  business_insights: "Business Insights",
  lead_follow_up: "Lead Follow-up",
  gym_assistant: "AI Assistant Conversations",
  gym_assistant_summary: "Assistant Conversation Summaries",
};

  return (
    labels[feature] ||
    feature.replace(/_/g, " ").replace(/\b\w/g, (char) =>
      char.toUpperCase()
    )
  );
}

export default function AIAnalyticsPage() {
  const router = useRouter();

  const [range, setRange] = useState<Range>(30);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(
    async (selectedRange: Range, isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const response = await fetch(
          `/api/analytics/ai-usage?days=${selectedRange}`,
          { method: "GET", cache: "no-store" }
        );

        const result = await response.json();

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        if (response.status === 403) {
          throw new Error(
            "Only gym owners and admins can access AI analytics."
          );
        }

        if (!response.ok || !result.success) {
          throw new Error(
            result.error || "Unable to load AI usage analytics."
          );
        }

        setData(result as AnalyticsData);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    fetchAnalytics(range);
  }, [range, fetchAnalytics]);

  const summary = data?.summary;

  const maxDailyRequests = Math.max(
    1,
    ...(data?.dailyUsage.map((item) => item.requests) || [])
  );

  const maxDailyTokens = Math.max(
    1,
    ...(data?.dailyUsage.map(
      (item) => item.inputTokens + item.outputTokens
    ) || [])
  );

  return (
    <div className="min-h-screen bg-[#080b12] text-white">
      <div className="mx-auto max-w-[1500px] p-5 md:p-8">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <button
              onClick={() => router.push("/dashboard")}
              className="mb-5 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
            >
              <ArrowLeft size={17} />
              Back to Dashboard
            </button>

            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-3 text-blue-400">
                <BrainCircuit size={27} />
              </div>

              <div>
                <h1 className="text-2xl font-bold md:text-3xl">
                  AI Usage Analytics
                </h1>
                <p className="mt-1 text-sm text-gray-400">
                  Monitor AI activity, token consumption and performance.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#111722] p-1">
              {([7, 30, 90] as Range[]).map((days) => (
                <button
                  key={days}
                  onClick={() => setRange(days)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    range === days
                      ? "bg-blue-600 text-white"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {days} Days
                </button>
              ))}
            </div>

            <button
              onClick={() => fetchAnalytics(range, true)}
              disabled={refreshing || loading}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertTriangle size={19} />
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && !data ? (
          <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 text-gray-400">
            <Loader2 size={34} className="animate-spin text-blue-400" />
            <p className="text-sm">Loading AI analytics...</p>
          </div>
        ) : data && summary ? (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

              <div className={cardStyle}>
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-sm text-gray-400">
                    Total AI Requests
                  </span>
                  <Zap className="text-blue-400" size={21} />
                </div>
                <p className="text-3xl font-bold">
                  {formatNumber(summary.totalRequests)}
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  Last {range} days
                </p>
              </div>

              <div className={cardStyle}>
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-sm text-gray-400">
                    Successful Requests
                  </span>
                  <CheckCircle2 className="text-emerald-400" size={21} />
                </div>
                <p className="text-3xl font-bold text-emerald-400">
                  {formatNumber(summary.successfulRequests)}
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  {summary.totalRequests > 0
                    ? `${(
                        (summary.successfulRequests /
                          summary.totalRequests) *
                        100
                      ).toFixed(1)}% success rate`
                    : "No requests recorded"}
                </p>
              </div>

              <div className={cardStyle}>
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-sm text-gray-400">
                    Failed Requests
                  </span>
                  <XCircle className="text-red-400" size={21} />
                </div>
                <p className="text-3xl font-bold text-red-400">
                  {formatNumber(summary.failedRequests)}
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  {formatNumber(summary.rateLimitedRequests)} rate limited
                </p>
              </div>

              <div className={cardStyle}>
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-sm text-gray-400">
                    Total Tokens
                  </span>
                  <Sparkles className="text-purple-400" size={21} />
                </div>
                <p className="text-3xl font-bold">
                  {formatNumber(summary.totalTokens)}
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  Input + output tokens
                </p>
              </div>
            </div>

            {/* Token and Performance */}
            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">

              <div className={`${cardStyle} lg:col-span-2`}>
                <div className="mb-6 flex items-center gap-2">
                  <Activity size={20} className="text-blue-400" />
                  <h2 className="font-semibold">Token Consumption</h2>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/[0.06] bg-black/20 p-5">
                    <p className="text-sm text-gray-400">Input Tokens</p>
                    <p className="mt-3 text-2xl font-bold">
                      {formatNumber(summary.totalInputTokens)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-black/20 p-5">
                    <p className="text-sm text-gray-400">Output Tokens</p>
                    <p className="mt-3 text-2xl font-bold">
                      {formatNumber(summary.totalOutputTokens)}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex justify-between text-xs text-gray-400">
                    <span>Input</span>
                    <span>Output</span>
                  </div>

                  <div className="flex h-3 overflow-hidden rounded-full bg-white/5">
                    {summary.totalTokens > 0 && (
                      <>
                        <div
                          className="bg-blue-500"
                          style={{
                            width: `${
                              (summary.totalInputTokens /
                                summary.totalTokens) *
                              100
                            }%`,
                          }}
                        />
                        <div
                          className="bg-purple-500"
                          style={{
                            width: `${
                              (summary.totalOutputTokens /
                                summary.totalTokens) *
                              100
                            }%`,
                          }}
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className={cardStyle}>
                <div className="mb-6 flex items-center gap-2">
                  <Clock size={20} className="text-cyan-400" />
                  <h2 className="font-semibold">Performance</h2>
                </div>

                <p className="text-sm text-gray-400">
                  Average response time
                </p>

                <p className="mt-4 text-3xl font-bold">
                  {(summary.averageLatencyMs / 1000).toFixed(2)}
                  <span className="ml-2 text-base font-normal text-gray-400">
                    seconds
                  </span>
                </p>

                <div className="mt-6 rounded-xl border border-white/[0.06] bg-black/20 p-4">
                  <p className="text-xs text-gray-500">
                    Recorded AI requests
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatNumber(summary.totalRequests)}
                  </p>
                </div>
              </div>
            </div>

            {/* Provider and Feature Breakdown */}
            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">

              <div className={cardStyle}>
                <div className="mb-6 flex items-center gap-2">
                  <BrainCircuit size={20} className="text-blue-400" />
                  <h2 className="font-semibold">Provider Breakdown</h2>
                </div>

                {data.providers.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No provider usage recorded.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {data.providers.map((provider) => (
                      <div key={provider.provider}>
                        <div className="mb-2 flex justify-between">
                          <span className="text-sm font-medium capitalize">
                            {provider.provider}
                          </span>
                          <span className="text-sm text-gray-400">
                            {provider.requests} requests
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-white/5">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{
                              width: `${
                                (provider.requests /
                                  Math.max(1, summary.totalRequests)) *
                                100
                              }%`,
                            }}
                          />
                        </div>

                        <p className="mt-2 text-xs text-gray-500">
                          {formatNumber(
                            provider.inputTokens + provider.outputTokens
                          )}{" "}
                          tokens
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={cardStyle}>
                <div className="mb-6 flex items-center gap-2">
                  <Sparkles size={20} className="text-purple-400" />
                  <h2 className="font-semibold">AI Feature Usage</h2>
                </div>

                {data.features.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No feature usage recorded.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {data.features.map((feature) => (
                      <div key={feature.feature}>
                        <div className="mb-2 flex justify-between gap-3">
                          <span className="text-sm font-medium">
                            {formatFeature(feature.feature)}
                          </span>
                          <span className="text-sm text-gray-400">
                            {feature.requests} requests
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-white/5">
                          <div
                            className="h-full rounded-full bg-purple-500"
                            style={{
                              width: `${
                                (feature.requests /
                                  Math.max(1, summary.totalRequests)) *
                                100
                              }%`,
                            }}
                          />
                        </div>

                        <p className="mt-2 text-xs text-gray-500">
                          {formatNumber(
                            feature.inputTokens + feature.outputTokens
                          )}{" "}
                          tokens
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Daily Usage */}
            <div className={`mt-6 ${cardStyle}`}>
              <div className="mb-6 flex items-center gap-2">
                <CalendarDays size={20} className="text-cyan-400" />
                <h2 className="font-semibold">Daily AI Activity</h2>
              </div>

              {data.dailyUsage.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-500">
                  No AI activity recorded during this period.
                </p>
              ) : (
                <div className="space-y-5">
                  {data.dailyUsage.map((day) => (
                    <div key={day.date}>
                      <div className="mb-2 flex flex-wrap justify-between gap-2">
                        <span className="text-sm text-gray-300">
                          {formatDate(day.date)}
                        </span>
                        <span className="text-xs text-gray-500">
                          {day.requests} requests ·{" "}
                          {formatNumber(
                            day.inputTokens + day.outputTokens
                          )}{" "}
                          tokens
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full bg-cyan-500"
                          style={{
                            width: `${
                              (day.requests / maxDailyRequests) * 100
                            }%`,
                          }}
                        />
                      </div>

                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full bg-purple-500"
                          style={{
                            width: `${
                              ((day.inputTokens + day.outputTokens) /
                                maxDailyTokens) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cost Tracking */}
            <div className="mt-6 rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-950/30 to-[#111722] p-6">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400">
                  <Coins size={24} />
                </div>

                <div>
                  <h2 className="font-semibold text-white">
                    AI Cost Tracking
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-400">
                    Cost tracking is not configured yet. The database
                    currently stores placeholder cost values, so recorded
                    costs should not be treated as actual provider charges.
                  </p>

                  <span className="mt-4 inline-flex rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
                    Cost tracking unavailable
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-gray-600">
              GymOS AI Analytics · Last {range} days · Gym-isolated usage data
            </p>
          </>
        ) : !error ? (
          <div className="rounded-2xl border border-white/10 bg-[#111722] p-10 text-center text-gray-400">
            No analytics data available.
          </div>
        ) : null}
      </div>
    </div>
  );
}