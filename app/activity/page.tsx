"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Search,
  Users,
  RefreshCw,
  AlertCircle,
  Download,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ActivityItem = {
  id: string;
  memberName: string;
  description: string;
  date: string;
  timestamp: number;
  amount: string;
  category: "member" | "payment";
  href: string;
  status?: string;
};

type MemberRow = {
  id: string;
  full_name: string;
  created_at: string;
};

type PaymentRow = {
  id: string;
  amount: number;
  payment_method: string;
  payment_status: string;
  payment_date: string;
  members: {
    full_name: string;
  } | null;
};

const PAGE_SIZE = 20;

export default function ActivityHistoryPage() {
  const supabase = createClient();
  const router = useRouter();

  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<
    "all" | "members" | "payments"
  >("all");
  const [dateFilter, setDateFilter] = useState<
    "all" | "today" | "7days" | "30days"
  >("all");

  const [todayStart, setTodayStart] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const now = new Date();

    setTodayStart(
      new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      ).getTime()
    );
  }, []);

  useEffect(() => {
    async function loadActivities() {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.push("/login");
        return;
      }

      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (gymError || !gymUser) {
        setError("Unable to identify your gym. Please try again.");
        setLoading(false);
        return;
      }

      const gymId = gymUser.gym_id;

      const [memberResult, paymentResult] = await Promise.all([
        supabase
          .from("members")
          .select("id, full_name, created_at")
          .eq("gym_id", gymId)
          .eq("is_archived", false)
          .order("created_at", { ascending: false }),

        supabase
          .from("payments")
          .select(`
            id,
            amount,
            payment_method,
            payment_status,
            payment_date,
            members!payments_gym_member_fk!inner(full_name)
          `)
          .eq("gym_id", gymId)
          .order("payment_date", { ascending: false }),
      ]);

      if (memberResult.error || paymentResult.error) {
        setError(
          memberResult.error?.message ||
            paymentResult.error?.message ||
            "Unable to load activity history."
        );
        setLoading(false);
        return;
      }

      const memberRows = (memberResult.data || []) as MemberRow[];
      const paymentRows = (paymentResult.data || []) as unknown as PaymentRow[];

      const memberActivities: ActivityItem[] = memberRows.map((member) => ({
        id: `member-${member.id}`,
        memberName: member.full_name,
        description: "Registered as a new member",
        date: new Date(member.created_at).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
        timestamp: new Date(member.created_at).getTime(),
        amount: "New Member",
        category: "member",
        href: `/members/${member.id}/edit?id=${member.id}`,
      }));

      const paymentActivities: ActivityItem[] = paymentRows.map((payment) => ({
        id: `payment-${payment.id}`,
        memberName: payment.members?.full_name || "Unknown Member",
        description: `${payment.payment_status.charAt(0).toUpperCase() + payment.payment_status.slice(1)} payment via ${payment.payment_method}`,
        date: new Date(payment.payment_date).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
        timestamp: new Date(payment.payment_date).getTime(),
        amount: `₹${Number(payment.amount).toLocaleString("en-IN")}`,
        category: "payment",
        href: `/payments/${payment.id}/receipt`,
        status: payment.payment_status.toLowerCase(),
      }));

      setActivities(
        [...memberActivities, ...paymentActivities].sort(
          (a, b) => b.timestamp - a.timestamp
        )
      );

      setLoading(false);
    }

    loadActivities();
  }, [router, supabase]);

  const filteredActivities = useMemo(() => {
    const cutoff =
      todayStart === null
        ? null
        : dateFilter === "today"
          ? todayStart
          : dateFilter === "7days"
            ? todayStart - 6 * 24 * 60 * 60 * 1000
            : dateFilter === "30days"
              ? todayStart - 29 * 24 * 60 * 60 * 1000
              : null;

    return activities.filter((item) => {
      const matchesSearch = item.memberName
        .toLowerCase()
        .includes(search.toLowerCase().trim());

      const matchesCategory =
        category === "all" ||
        (category === "members" && item.category === "member") ||
        (category === "payments" && item.category === "payment");

      const matchesDate =
        cutoff === null || item.timestamp >= cutoff;

      return matchesSearch && matchesCategory && matchesDate;
    });
  }, [activities, search, category, dateFilter, todayStart]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredActivities.length / PAGE_SIZE)
  );

  const paginatedActivities = filteredActivities.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search, category, dateFilter]);

  const memberCount = filteredActivities.filter(
    (item) => item.category === "member"
  ).length;

  const paymentCount = filteredActivities.filter(
    (item) => item.category === "payment"
  ).length;

  const exportActivities = () => {
  if (filteredActivities.length === 0) return;

  const headers = [
    "Date",
    "Member Name",
    "Category",
    "Activity",
    "Amount",
    "Status",
  ];

  const rows = filteredActivities.map((item) => [
    item.date,
    item.memberName,
    item.category,
    item.description,
    item.amount,
    item.status || "N/A",
  ]);

  const escapeCSV = (value: string) =>
    `"${String(value).replace(/"/g, '""')}"`;

  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => row.map(escapeCSV).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `GymOS-Activity-History-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};

  return (
    <main className="min-h-screen bg-[#080b12] px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-cyan-400"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-3">
              <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-3">
                <Activity className="text-cyan-400" size={24} />
              </div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Activity History
              </h1>
            </div>

            <p className="text-sm text-gray-400">
              Track member registrations and payment activity across your gym.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
  <button
    onClick={exportActivities}
    disabled={filteredActivities.length === 0 || loading}
    className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-2.5 text-sm font-medium text-cyan-400 transition hover:bg-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-40"
  >
    <Download size={16} />
    Export CSV
  </button>

  <button
    onClick={() => window.location.reload()}
    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium transition hover:bg-white/10"
  >
    <RefreshCw size={16} />
    Refresh
  </button>
</div>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-gray-400">Total Activities</span>
              <Activity className="text-cyan-400" size={20} />
            </div>
            <p className="text-2xl font-bold">
              {filteredActivities.length}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-gray-400">Registrations</span>
              <Users className="text-blue-400" size={20} />
            </div>
            <p className="text-2xl font-bold">{memberCount}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-gray-400">Payments</span>
              <CreditCard className="text-emerald-400" size={20} />
            </div>
            <p className="text-2xl font-bold">{paymentCount}</p>
          </div>
        </div>

        <div className="mb-6 rounded-2xl border border-white/10 bg-[#111722] p-4 sm:p-5">
          <div className="relative mb-5">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              size={18}
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by member name..."
              className="w-full rounded-xl border border-white/10 bg-[#080b12] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-cyan-400/50"
            />
          </div>

          <div className="mb-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
              Activity Type
            </p>

            <div className="flex flex-wrap gap-2">
              {[
                { label: "All", value: "all" },
                { label: "Members", value: "members" },
                { label: "Payments", value: "payments" },
              ].map((item) => (
                <button
                  key={item.value}
                  onClick={() =>
                    setCategory(
                      item.value as "all" | "members" | "payments"
                    )
                  }
                  className={`rounded-lg px-4 py-2 text-sm transition ${
                    category === item.value
                      ? "bg-cyan-400 text-black"
                      : "border border-white/10 bg-white/5 text-gray-400 hover:bg-white/10"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
              Date Range
            </p>

            <div className="flex flex-wrap gap-2">
              {[
                { label: "All Time", value: "all" },
                { label: "Today", value: "today" },
                { label: "Last 7 Days", value: "7days" },
                { label: "Last 30 Days", value: "30days" },
              ].map((item) => (
                <button
                  key={item.value}
                  onClick={() =>
                    setDateFilter(
                      item.value as "all" | "today" | "7days" | "30days"
                    )
                  }
                  className={`rounded-lg px-4 py-2 text-sm transition ${
                    dateFilter === item.value
                      ? "bg-cyan-400 text-black"
                      : "border border-white/10 bg-white/5 text-gray-400 hover:bg-white/10"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="font-semibold">Activity Timeline</h2>
            <p className="mt-1 text-xs text-gray-500">
              Showing {filteredActivities.length} matching activities
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-gray-400">
              <RefreshCw className="animate-spin" size={20} />
              Loading activity history...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center py-16 text-center">
              <AlertCircle className="mb-3 text-red-400" size={30} />
              <p className="text-sm text-red-300">{error}</p>
            </div>
          ) : paginatedActivities.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-20 text-center">
              <Activity className="mb-4 text-gray-600" size={36} />
              <h3 className="font-semibold">No activities found</h3>
              <p className="mt-2 text-sm text-gray-500">
                Try changing your search or filters.
              </p>
              <button
                onClick={() => {
                  setSearch("");
                  setCategory("all");
                  setDateFilter("all");
                }}
                className="mt-4 text-sm font-medium text-cyan-400 hover:text-cyan-300"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {paginatedActivities.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex flex-col gap-3 px-5 py-5 transition hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`mt-1 rounded-xl p-2.5 ${
                        item.category === "member"
                          ? "bg-blue-400/10 text-blue-400"
                          : "bg-emerald-400/10 text-emerald-400"
                      }`}
                    >
                      {item.category === "member" ? (
                        <Users size={19} />
                      ) : (
                        <CreditCard size={19} />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="font-semibold text-white">
                        {item.memberName}
                      </p>
                      <p className="mt-1 text-sm text-gray-400">
                        {item.description}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {item.date}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        item.category === "member"
                          ? "bg-blue-400/10 text-blue-400"
                          : item.status === "completed" ||
                              item.status === "paid" ||
                              item.status === "success"
                            ? "bg-emerald-400/10 text-emerald-400"
                            : item.status === "pending"
                              ? "bg-amber-400/10 text-amber-400"
                              : "bg-red-400/10 text-red-400"
                      }`}
                    >
                      {item.category === "member" ? "Registration" : item.status}
                    </span>

                    <span className="text-sm font-bold text-white">
                      {item.amount}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {!loading && !error && filteredActivities.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-gray-500">
                Page {currentPage} of {totalPages}
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={currentPage === 1}
                  className="rounded-lg border border-white/10 p-2 text-gray-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                  disabled={currentPage === totalPages}
                  className="rounded-lg border border-white/10 p-2 text-gray-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}