"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAnalyticsEntitlements } from "@/lib/saas/use-analytics-entitlements";
import {
  ArrowLeft,
  Activity,
  Users,
  CalendarDays,
  TrendingUp,
  Clock,
  RefreshCw,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AttendanceRecord = {
  id: string;
  member_id: string;
  check_in_at: string;
  check_out_at: string | null;
};

export default function AttendanceAnalyticsPage() {
  const router = useRouter();
  const {
  analytics: analyticsAccess,
  loading: entitlementsLoading,
  error: entitlementsError,
} = useAnalyticsEntitlements();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [selectedRange, setSelectedRange] = useState<7 | 30 | 90>(30);

  useEffect(() => {
  setCurrentTime(new Date());

  const timer = setInterval(() => {
    setCurrentTime(new Date());
  }, 60000);

  return () => clearInterval(timer);
}, []);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/login");
        return;
      }

      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id")
        .eq("user_id", userData.user.id)
        .maybeSingle();

      if (gymError || !gymUser) {
        throw new Error("Gym account not found.");
      }

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 89);
      startDate.setHours(0, 0, 0, 0);

      const { data, error: attendanceError } = await supabase
        .from("attendance")
        .select("id, member_id, check_in_at, check_out_at")
        .eq("gym_id", gymUser.gym_id)
        .gte("check_in_at", startDate.toISOString())
        .order("check_in_at", { ascending: false });

      if (attendanceError) {
        throw attendanceError;
      }

      setRecords((data || []) as AttendanceRecord[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load attendance analytics."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

 useEffect(() => {
  if (entitlementsLoading) return;

  if (entitlementsError) {
    setError(entitlementsError);
    setLoading(false);
    return;
  }

  fetchAnalytics();
}, [fetchAnalytics, entitlementsLoading, entitlementsError]);

  function getDateKey(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  const today = currentTime ?? new Date(0);
const todayKey = getDateKey(today);

const rangeStart = new Date(today);
rangeStart.setDate(rangeStart.getDate() - (selectedRange - 1));
rangeStart.setHours(0, 0, 0, 0);

const rangeRecords = records.filter((record) => {
  const recordDate = new Date(record.check_in_at);

  return (
    recordDate >= rangeStart &&
    recordDate <= today
  );
});

const todayRecords = records.filter(
  (record) =>
    getDateKey(new Date(record.check_in_at)) === todayKey
);

const currentMonthRecords = records.filter((record) => {
  const date = new Date(record.check_in_at);

  return (
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
});

const previousMonthDate = new Date(
  today.getFullYear(),
  today.getMonth() - 1,
  1
);

const previousMonthRecords = records.filter((record) => {
  const date = new Date(record.check_in_at);

  return (
    date.getMonth() === previousMonthDate.getMonth() &&
    date.getFullYear() === previousMonthDate.getFullYear()
  );
});

const dailyCounts = Array.from(
  { length: selectedRange },
  (_, index) => {
    const date = new Date(rangeStart);
    date.setDate(rangeStart.getDate() + index);

    const key = getDateKey(date);

    return {
      key,
      label:
        selectedRange === 7
          ? date.toLocaleDateString("en-IN", {
              weekday: "short",
            })
          : date.toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
            }),
      count: rangeRecords.filter(
        (record) =>
          getDateKey(new Date(record.check_in_at)) === key
      ).length,
    };
  }
);

const maxDailyCount = Math.max(
  ...dailyCounts.map((item) => item.count),
  1
);

const dailyAverage = Math.round(
  rangeRecords.length / selectedRange
);

const uniqueMembers = new Set(
  rangeRecords.map((record) => record.member_id)
).size;

const peakDay = dailyCounts.reduce(
  (peak, current) =>
    current.count > peak.count ? current : peak,
  dailyCounts[0]
);

const monthlyDifference =
  currentMonthRecords.length -
  previousMonthRecords.length;

const dailyBreakdown = dailyCounts
  .map((item) => ({
    ...item,
    date: new Date(`${item.key}T12:00:00`),
  }))
  .reverse();

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              onClick={() => router.push("/dashboard")}
              className="mb-5 flex items-center gap-2 text-sm text-gray-400 transition hover:text-cyan-400"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>

            <div className="mb-2 flex items-center gap-2 text-cyan-400">
              <Activity size={19} />
              <span className="text-sm font-semibold">
                GYMOS ANALYTICS
              </span>
            </div>

            <h1 className="text-3xl font-bold">
              Attendance Analytics
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Understand member attendance and gym activity.
            </p>
          </div>

          <button
            onClick={fetchAnalytics}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-4 py-2.5 text-sm text-gray-300 transition hover:border-cyan-500/40 hover:text-cyan-400 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

      {analyticsAccess.advanced && (
  <>
        {/* Date Range Selector */}
<div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111722] p-4">
  <div>
    <h2 className="text-sm font-semibold text-white">
      Analytics Period
    </h2>
    <p className="mt-1 text-xs text-slate-400">
      Select the attendance reporting period
    </p>
  </div>

  <div className="flex rounded-xl border border-white/10 bg-[#080b12] p-1">
    {([7, 30, 90] as const).map((days) => (
      <button
        key={days}
        type="button"
        onClick={() => setSelectedRange(days)}
        className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
          selectedRange === days
            ? "bg-cyan-500 text-black shadow-lg shadow-cyan-500/20"
            : "text-slate-400 hover:text-white"
        }`}
      >
        {days} Days
      </button>
    ))}
  </div>
</div>

        {/* Error */}
        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="animate-spin text-cyan-400" size={32} />
          </div>
        ) : (
          <>
            {/* Statistics */}
            <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

              <StatCard
                title="Today's Check-ins"
                value={todayRecords.length}
                description="Attendance sessions today"
                icon={<Activity size={21} />}
                color="text-cyan-400"
              />

              <StatCard
              title={`Last ${selectedRange} Days`}
              value={rangeRecords.length}
              description="Total attendance sessions"
              icon={<CalendarDays size={21} />}
              color="text-blue-400"
              />

              <StatCard
                title="Daily Average"
                value={dailyAverage}
                description="Average check-ins per day"
                icon={<TrendingUp size={21} />}
                color="text-green-400"
              />

              <StatCard
                title="Active Visitors"
                value={uniqueMembers}
                description={`Unique members in last ${selectedRange} days`}
                icon={<Users size={21} />}
                color="text-purple-400"
              />
            </div>
            </>
)}

{analyticsAccess.advanced && (
  <>
            {/* Weekly Chart */}
            <section className="mb-7 rounded-2xl border border-white/10 bg-[#111722] p-5 md:p-6">
              <div className="mb-7">
                <h2 className="font-semibold">
                  {`Attendance Trend — Last ${selectedRange} Days`}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Daily check-ins over the selected period
                </p>
              </div>

              <div className="flex h-64 items-end justify-between gap-3">
                {dailyCounts.map((item) => (
                  <div
                    key={item.key}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-3"
                  >
                    <span className="text-xs text-gray-400">
                      {item.count}
                    </span>

                    <div className="flex h-44 w-full items-end justify-center">
                      <div
                        className="w-full max-w-14 rounded-t-lg bg-cyan-500 transition-all duration-500"
                        style={{
                          height: `${Math.max(
                            (item.count / maxDailyCount) * 100,
                            item.count > 0 ? 5 : 0
                          )}%`,
                        }}
                      />
                    </div>

                    <span className="text-xs text-gray-500">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center gap-2 text-xs text-gray-500">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                Daily check-ins
              </div>
            </section>
             </>
)}

            {/* Monthly Summary */}
            <div className="mb-7 grid grid-cols-1 gap-4 md:grid-cols-2">

              <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">
                    This Month
                  </p>
                  <CalendarDays className="text-cyan-400" size={20} />
                </div>

                <h2 className="mt-3 text-3xl font-bold">
                  {currentMonthRecords.length}
                </h2>

                <p className="mt-2 text-xs text-gray-500">
                  Attendance sessions this month
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">
                    Previous Month
                  </p>
                  <Clock className="text-purple-400" size={20} />
                </div>

                <h2 className="mt-3 text-3xl font-bold">
                  {previousMonthRecords.length}
                </h2>

                <p className="mt-2 text-xs text-gray-500">
                  {monthlyDifference > 0
                    ? `${monthlyDifference} more check-ins than previous month`
                    : monthlyDifference < 0
                    ? `${Math.abs(monthlyDifference)} fewer check-ins than previous month`
                    : "Same attendance as previous month"}
                </p>
              </div>
            </div>
            {!analyticsAccess.advanced && (
  <div className="rounded-2xl border border-cyan-500/20 bg-[#111722] p-5">
    <h3 className="text-lg font-semibold text-white">
      Unlock Advanced Attendance Analytics
    </h3>
    <p className="mt-2 text-sm text-gray-400">
      Upgrade to Professional to access attendance trends, peak
      attendance insights and detailed daily breakdowns.
    </p>
  </div>
)}

{analyticsAccess.advanced && (
  <>
            {/* Peak Day */}
            <section className="mb-7 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
                  <TrendingUp size={23} />
                </div>

                <div>
                  <p className="text-sm text-gray-400">
                    {`Peak Attendance Day — Last ${selectedRange} Days`}
                  </p>

                  <h2 className="mt-1 text-xl font-bold">
                    {peakDay.label} · {peakDay.count} check-ins
                  </h2>
                </div>
              </div>
            </section>
            </>
)}

{analyticsAccess.advanced && (
  <>
            {/* Daily Breakdown */}
            <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">

              <div className="border-b border-white/10 px-5 py-4">
                <h2 className="font-semibold">
                  Daily Attendance Breakdown
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  {`Last ${selectedRange} days of attendance activity`}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Day</th>
                      <th className="px-5 py-4">Check-ins</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-white/5">
                    {dailyBreakdown.map((item) => (
                      <tr key={item.key}>
                        <td className="px-5 py-4 text-gray-300">
                          {item.date.toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>

                        <td className="px-5 py-4 text-gray-400">
                          {item.date.toLocaleDateString("en-IN", {
                            weekday: "long",
                          })}
                        </td>

                        <td className="px-5 py-4 font-semibold text-cyan-400">
                          {item.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            </>
)}
          </>
        )}
      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">{title}</p>
        <span className={color}>{icon}</span>
      </div>

      <h2 className="mt-3 text-3xl font-bold">
        {value.toLocaleString("en-IN")}
      </h2>

      <p className="mt-1 text-xs text-gray-500">
        {description}
      </p>
    </div>
  );
}