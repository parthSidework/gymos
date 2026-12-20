"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import MembershipAlerts from "./components/MembershipAlerts";
import {
  Activity,
  BarChart3,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  QrCode,
  RefreshCw,
  Receipt,
  Search,
  Settings,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
  AlertTriangle,
  X,
  Zap,
} from "lucide-react";

const navigation: {
  name: string;
  href?: string;
  icon: React.ElementType;
}[] = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { name: "Members", href: "/members", icon: Users },
  { name: "Memberships", href: "/membership-plans", icon: CreditCard },
  { name: "Attendance", href: "/attendance", icon: CalendarDays },
  { name: "QR Management", href: "/qr-management", icon: QrCode },
  { name: "Payments", href: "/payments", icon: Wallet },
  { name: "Activity History", href: "/activity", icon: Activity },
  { name: "Expenses", href: "/expenses", icon: Receipt },
  { name: "Trainers", icon: Dumbbell },
  { name: "Leads & CRM", icon: TrendingUp },
  {
    name: "Revenue Analytics",
    href: "/analytics/revenue",
    icon: BarChart3,
  },
  {
  name: "Attendance Analytics",
  href: "/analytics/attendance",
  icon: BarChart3,
},
];


export default function DashboardPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activePage, setActivePage] = useState("Overview");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [currentDate, setCurrentDate] = useState("");
  const [isDashboardLoading, setIsDashboardLoading] = useState(true);
  const [dashboardGymId, setDashboardGymId] = useState<string | null>(null);
  const [dashboardError, setDashboardError] = useState("");
  const [dashboardRetry, setDashboardRetry] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isLoadingDashboardRef = useRef(false);
  const [hasLoadedDashboard, setHasLoadedDashboard] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");

  useEffect(() => {
  setCurrentDate(
    new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  );
}, []);

  const [stats, setStats] = useState([
  {
    title: "Total Members",
    value: "—",
    change: "Loading",
    description: "Non-archived members",
    icon: Users,
  },
  {
    title: "Monthly Revenue",
    value: "—",
    change: "Loading",
    description: "Paid payments this month",
    icon: Wallet,
  },
  {
    title: "Today's Attendance",
    value: "—",
    change: "Coming soon",
    description: "Attendance tracking coming soon",
    icon: Activity,
  },
  {
    title: "Active Memberships",
    value: "—",
    change: "Loading",
    description: "Currently active memberships",
    icon: CreditCard,
  },
  {
  title: "Monthly Expenses",
  value: "—",
  change: "Loading",
  description: "Expenses this month",
  icon: Receipt,
},
{
  title: "Net Profit",
  value: "—",
  change: "Loading",
  description: "Revenue minus expenses",
  icon: TrendingUp,
},
{
  title: "Profit Margin",
  value: "—",
  change: "Loading",
  description: "Net profit percentage",
  icon: BarChart3,
},
]);

const [membershipBreakdown, setMembershipBreakdown] = useState([
  { label: "Active", value: 0, color: "bg-blue-500" },
  { label: "Expired", value: 0, color: "bg-purple-500" },
  { label: "On Hold", value: 0, color: "bg-green-500" },
]);

const [chartData, setChartData] = useState<number[]>(
  Array(12).fill(0)
);

const [chartMonths, setChartMonths] = useState<string[]>([]);

const [monthlyRevenueData, setMonthlyRevenueData] = useState<number[]>(
  Array(12).fill(0)
);
const [monthlyExpenseData, setMonthlyExpenseData] = useState<number[]>(
  Array(12).fill(0)
);

const [monthlyProfitData, setMonthlyProfitData] = useState<number[]>(
  Array(12).fill(0)
);

const [chartRange, setChartRange] = useState<6 | 12>(12);
const [showChartRangeMenu, setShowChartRangeMenu] = useState(false);

const [activities, setActivities] = useState<
  {
    id: string;
    name: string;
    action: string;
    time: string;
    amount: string;
    timestamp: number;
    href: string;
    paymentStatus?: string;
  }[]
>([]);

const [activityFilter, setActivityFilter] = useState<
  "all" | "members" | "payments"
>("all");

const [activityDateFilter, setActivityDateFilter] = useState<
  "all" | "today" | "7days" | "30days"
>("all");

const [todayStart, setTodayStart] = useState<number | null>(null);

const [renewals, setRenewals] = useState<
  {
    id: string;
    name: string;
    plan: string;
    date: string;
    color: string;
  }[]
>([]);

const [paymentAlerts, setPaymentAlerts] = useState({
  pendingCount: 0,
  pendingAmount: 0,
  failedCount: 0,
  failedAmount: 0,
});

const [gymProfile, setGymProfile] = useState({
  gymName: "Loading...",
  ownerName: "Loading...",
  role: "",
});

useEffect(() => {
  async function loadDashboardStats() {
    if (isLoadingDashboardRef.current) return;
    isLoadingDashboardRef.current = true;
    if (!hasLoadedDashboard) {
  setIsDashboardLoading(true);
}

setDashboardError("");
setIsRefreshing(true);
    const supabase = createClient();

    try {
      // Get authenticated user
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
  console.error("Authentication error:", authError);

  setDashboardError("Unable to verify your login. Please sign in again.");
  setIsDashboardLoading(false);
  setHasLoadedDashboard(true);
  return;
}

      // Identify the user's gym
      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", user.id)
        .single();

      if (gymError || !gymUser) {
  console.error("Gym association error:", gymError);

  setDashboardError("Unable to find your gym account.");
  setIsDashboardLoading(false);
  setHasLoadedDashboard(true);
  return;
}

      const gymId = gymUser.gym_id;
      setDashboardGymId(gymId);

      const { data: gym, error: profileError } = await supabase
  .from("gyms")
  .select("name")
  .eq("id", gymId)
  .single();

if (profileError) {
  throw profileError;
}

const ownerName =
  user.user_metadata?.full_name ||
  user.user_metadata?.name ||
  user.email ||
  "Gym Owner";

setGymProfile({
  gymName: gym?.name || "My Gym",
  ownerName,
  role: gymUser.role,
});

      // Current calendar month boundaries
      const now = new Date();

      const monthStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      ).toISOString();

      const nextMonthStart = new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        1
      ).toISOString();

      // Fetch dashboard data
      const [
  membersResult,
  memberStatusesResult,
  membershipsResult,
  revenueChartResult,
  recentPaymentsResult,
  expensesResult,
  upcomingRenewalsResult,
  paymentAlertsResult,
recentMembersResult,
] = await Promise.all([
  // 1. Total members
  supabase
    .from("members")
    .select("id", { count: "exact", head: true })
    .eq("gym_id", gymId)
    .eq("is_archived", false),

  // 2. Aggregated member statuses
supabase.rpc("get_member_status_counts", {
  p_gym_id: gymId,
}),

  // 3. Active memberships
  supabase
    .from("member_memberships")
    .select("id, members!member_memberships_gym_member_fk!inner(is_archived)", {
  count: "exact",
  head: true,
})
    .eq("gym_id", gymId)
    .eq("status", "active")
    .eq("members.is_archived", false),

  

  // 4. Last 12 months revenue
  supabase.rpc("get_monthly_gym_revenue", {
  p_gym_id: gymId,
  p_start_date: new Date(
    now.getFullYear(),
    now.getMonth() - 11,
    1
  ).toLocaleDateString("en-CA"),
  p_end_date: new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    1
  ).toLocaleDateString("en-CA"),
}),

  // 5. Latest 5 payments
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
    .order("payment_date", { ascending: false })
    .limit(5),
    
  // 6. Last 12 months expenses
supabase
  .from("expenses")
  .select("amount, expense_date")
  .eq("gym_id", gymId)
  .gte(
    "expense_date",
    new Date(
      now.getFullYear(),
      now.getMonth() - 11,
      1
    ).toLocaleDateString("en-CA")
  )
  .lt(
    "expense_date",
    new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    ).toLocaleDateString("en-CA")
  ),

// 7. renewals query
supabase
  .from("member_memberships")
  .select(`
    id,
    plan_name_snapshot,
    end_date,
    members!member_memberships_gym_member_fk!inner(full_name, is_archived)
  `)
  .eq("gym_id", gymId)
  .eq("status", "active")
  .eq("members.is_archived", false)
  .gte("end_date", now.toLocaleDateString("en-CA"))
  .lte(
    "end_date",
    new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 30
    ).toLocaleDateString("en-CA")
  )
  .order("end_date", { ascending: true })
  .limit(5),

  // 8. Pending and failed payment alerts
supabase
  .from("payments")
  .select("amount, payment_status")
  .eq("gym_id", gymId)
  .in("payment_status", ["pending", "failed"]),

// 9. Latest member registrations
supabase
  .from("members")
  .select("id, full_name, created_at")
  .eq("gym_id", gymId)
  .eq("is_archived", false)
  .order("created_at", { ascending: false })
  .limit(5),
]);


// Detailed Supabase error handling

if (membersResult.error) {
  console.error("MEMBERS QUERY FAILED:", membersResult.error);
  throw membersResult.error;
}

if (memberStatusesResult.error) {
  console.error("MEMBER STATUS RPC FAILED:", memberStatusesResult.error);
  throw memberStatusesResult.error;
}

if (membershipsResult.error) {
  console.error("ACTIVE MEMBERSHIPS QUERY FAILED:", membershipsResult.error);
  throw membershipsResult.error;
}

if (revenueChartResult.error) {
  console.error("REVENUE RPC FAILED:", revenueChartResult.error);
  throw revenueChartResult.error;
}

if (recentPaymentsResult.error) {
  console.error("RECENT PAYMENTS QUERY FAILED:", recentPaymentsResult.error);
  throw recentPaymentsResult.error;
}

if (upcomingRenewalsResult.error) {
  console.error("UPCOMING RENEWALS QUERY FAILED:", upcomingRenewalsResult.error);
  throw upcomingRenewalsResult.error;
}

if (expensesResult.error) {
  console.error("EXPENSES QUERY FAILED:", expensesResult.error);
  throw expensesResult.error;
}

if (paymentAlertsResult.error) {
  console.error(
    "PAYMENT ALERTS QUERY FAILED:",
    paymentAlertsResult.error
  );
  throw paymentAlertsResult.error;
}
if (recentMembersResult.error) {
  console.error(
    "RECENT MEMBERS QUERY FAILED:",
    recentMembersResult.error
  );
  throw recentMembersResult.error;
}
      
// Calculate monthly paid revenue

type RevenueChartItem = {
  month_start: string;
  total_revenue: number | string;
};

const revenueItems: RevenueChartItem[] =
  (revenueChartResult.data || []) as RevenueChartItem[];

const monthlyRevenue = revenueItems
  .filter((item: RevenueChartItem) => {
    const monthDate = new Date(`${item.month_start}T00:00:00`);

    return (
      monthDate.getFullYear() === now.getFullYear() &&
      monthDate.getMonth() === now.getMonth()
    );
  })
  .reduce(
    (total: number, item: RevenueChartItem) =>
      total + Number(item.total_revenue),
    0
  );

// Current month financial performance
const monthlyExpenses = (expensesResult.data || []).reduce(
  (total: number, expense: { amount: number | string }) =>
    total + Number(expense.amount),
  0
);

const netProfit = monthlyRevenue - monthlyExpenses;

const profitMargin =
  monthlyRevenue > 0
    ? (netProfit / monthlyRevenue) * 100
    : 0;

// Calculate monthly expenses for the last 12 months
const monthlyExpenseTotals = Array(12).fill(0);

(expensesResult.data || []).forEach(
  (expense: {
    amount: number | string;
    expense_date: string;
  }) => {
    const expenseDate = new Date(
      `${expense.expense_date}T00:00:00`
    );

    const monthIndex =
      (expenseDate.getFullYear() - now.getFullYear()) * 12 +
      expenseDate.getMonth() -
      (now.getMonth() - 11);

    if (monthIndex >= 0 && monthIndex < 12) {
      monthlyExpenseTotals[monthIndex] += Number(expense.amount);
    }
  }
);

const monthlyTotals = Array(12).fill(0);

const months = Array.from({ length: 12 }, (_, index) => {
  const date = new Date(
    now.getFullYear(),
    now.getMonth() - 11 + index,
    1
  );

  return date.toLocaleString("en-IN", {
    month: "short",
  });
});

revenueItems.forEach((item: RevenueChartItem) => {
  const monthDate = new Date(`${item.month_start}T00:00:00`);

  const monthIndex =
    (monthDate.getFullYear() - now.getFullYear()) * 12 +
    monthDate.getMonth() -
    (now.getMonth() - 11);

  if (monthIndex >= 0 && monthIndex < 12) {
    monthlyTotals[monthIndex] = Number(item.total_revenue);
  }
});


const maxRevenue = Math.max(...monthlyTotals);

// Calculate monthly net profit
const monthlyProfitTotals = monthlyTotals.map(
  (revenue, index) =>
    revenue - monthlyExpenseTotals[index]
);

setMonthlyRevenueData(monthlyTotals);
setMonthlyExpenseData(monthlyExpenseTotals);
setMonthlyProfitData(monthlyProfitTotals);

setChartData(
  monthlyTotals.map((amount) =>
    maxRevenue > 0 ? (amount / maxRevenue) * 100 : 0
  )
);

setChartMonths(months);



// Recent payment activities
const paymentActivities = (recentPaymentsResult.data || []).map(
  (payment: any) => ({
    id: `payment-${payment.id}`,
    name: payment.members.full_name,
    action: `${payment.payment_status.charAt(0).toUpperCase() + payment.payment_status.slice(1)} payment via ${payment.payment_method}`,
    time: new Date(payment.payment_date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
    amount: `₹${Number(payment.amount).toLocaleString("en-IN")}`,
    paymentStatus: payment.payment_status.toLowerCase(),
    timestamp: new Date(payment.payment_date).getTime(),
    href: `/payments/${payment.id}/receipt`,
  })
);

// Recent member registrations
const memberActivities = (recentMembersResult.data || []).map(
  (member: any) => ({
    id: `member-${member.id}`,
    name: member.full_name,
    action: "Registered as a new member",
    time: new Date(member.created_at).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
    amount: "New Member",
    timestamp: new Date(member.created_at).getTime(),
    href: `/members/${member.id}/edit?id=${member.id}`,
  })
);

// Combine and sort newest first
const combinedActivities = [
  ...paymentActivities,
  ...memberActivities,
].sort((a, b) => b.timestamp - a.timestamp);

setActivities(combinedActivities);

const upcomingRenewals = (
  upcomingRenewalsResult.data || []
).map((membership: any) => {
  const expiryDate = new Date(
    `${membership.end_date}T00:00:00`
  );

  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const daysRemaining = Math.round(
    (expiryDate.getTime() - today.getTime()) /
      (1000 * 60 * 60 * 24)
  );

  return {
    id: membership.id,
    name: membership.members.full_name,
    plan: membership.plan_name_snapshot,
    date:
      daysRemaining === 0
        ? "Today"
        : daysRemaining === 1
          ? "Tomorrow"
          : expiryDate.toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            }),
    color:
      daysRemaining <= 3
        ? "text-red-400"
        : daysRemaining <= 7
          ? "text-yellow-400"
          : "text-gray-400",
  };
});

setRenewals(upcomingRenewals);

const outstandingPayments = paymentAlertsResult.data || [];

const pendingPayments = outstandingPayments.filter(
  (payment) => payment.payment_status === "pending"
);

const failedPayments = outstandingPayments.filter(
  (payment) => payment.payment_status === "failed"
);

setPaymentAlerts({
  pendingCount: pendingPayments.length,
  pendingAmount: pendingPayments.reduce(
    (total, payment) => total + Number(payment.amount),
    0
  ),
  failedCount: failedPayments.length,
  failedAmount: failedPayments.reduce(
    (total, payment) => total + Number(payment.amount),
    0
  ),
});

      const statusCounts = (memberStatusesResult.data || []).reduce(
  (counts: Record<string, number>, item: any) => {
    counts[item.status] = Number(item.total);
    return counts;
  },
  {}
);

setMembershipBreakdown([
  {
    label: "Active",
    value: statusCounts["active"] || 0,
    color: "bg-blue-500",
  },
  {
    label: "Expired",
    value: statusCounts["expired"] || 0,
    color: "bg-purple-500",
  },
  {
    label: "On Hold",
    value:
      (statusCounts["on_hold"] || 0) +
      (statusCounts["frozen"] || 0),
    color: "bg-green-500",
  },
]);
      const formatCurrency = (amount: number) =>
        new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0,
        }).format(amount);

        setHasLoadedDashboard(true);

setLastUpdated(
  new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  })
);

setIsDashboardLoading(false);

setStats((currentStats) =>
        currentStats.map((stat) => {
          if (stat.title === "Total Members") {
            return {
              ...stat,
              value: String(membersResult.count ?? 0),
              change: "Live",
            };
          }

          if (stat.title === "Monthly Revenue") {
            return {
              ...stat,
              value: formatCurrency(monthlyRevenue),
              change: "Live",
            };
          }

          if (stat.title === "Monthly Expenses") {
  return {
    ...stat,
    value: formatCurrency(monthlyExpenses),
    change: "This month",
  };
}

if (stat.title === "Net Profit") {
  return {
    ...stat,
    value: formatCurrency(netProfit),
    change: netProfit >= 0 ? "Profit" : "Loss",
  };
}

if (stat.title === "Profit Margin") {
  return {
    ...stat,
    value: `${profitMargin.toFixed(1)}%`,
    change: "This month",
  };
}

          if (stat.title === "Active Memberships") {
            return {
              ...stat,
              value: String(membershipsResult.count ?? 0),
              change: "Live",
            };
          }

          return stat;
        })
      );
    } catch (error) {
  console.error("Dashboard stats error:", error);

  setDashboardError(
  "We couldn't update your dashboard. Please try again."
);


  setIsDashboardLoading(false);
} finally {
  isLoadingDashboardRef.current = false;
  setIsRefreshing(false);
}
  }

  loadDashboardStats();
}, [dashboardRetry]);

useEffect(() => {
  const now = new Date();

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();

  setTodayStart(startOfToday);
}, []);

useEffect(() => {
  const refreshInterval = setInterval(() => {
    if (document.visibilityState === "visible") {
      setDashboardRetry((current) => current + 1);
    }
  }, 60000);

  const handleVisibilityChange = () => {
  if (
    document.visibilityState === "visible" &&
    !isLoadingDashboardRef.current
  ) {
    setDashboardRetry((current) => current + 1);
  }
};

  document.addEventListener("visibilitychange", handleVisibilityChange);

  return () => {
    clearInterval(refreshInterval);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  };
}, []);

function handleDashboardRefresh() {
  if (isRefreshing) return;

  setIsRefreshing(true);
  setDashboardRetry((current) => current + 1);
}

  async function handleLogout() {
    setIsLoggingOut(true);
    const supabase = createClient();

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Unable to logout. Please try again.");
      setIsLoggingOut(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  const dateCutoff =
  todayStart === null
    ? null
    : activityDateFilter === "today"
    ? todayStart
    : activityDateFilter === "7days"
    ? todayStart - 6 * 24 * 60 * 60 * 1000
    : activityDateFilter === "30days"
    ? todayStart - 29 * 24 * 60 * 60 * 1000
    : null;

  const filteredActivities = activities.filter((activity) => {
    const matchesCategory =
      activityFilter === "all" ||
      (activityFilter === "payments"
        ? activity.id.startsWith("payment-")
        : activity.id.startsWith("member-"));

    const matchesDate =
      dateCutoff === null || activity.timestamp >= dateCutoff;

    return matchesCategory && matchesDate;
  });

  return (
    <main className="min-h-screen bg-[#090B10] text-white">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-white/10 bg-[#10141D] transition-all duration-300
        ${sidebarOpen ? "w-64" : "w-20"}
        ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Logo */}
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-2">
              <Dumbbell size={23} />
            </div>

            {sidebarOpen && (
              <span className="text-xl font-bold">
                Gym<span className="text-blue-500">OS</span>
              </span>
            )}
          </div>

          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden rounded-lg p-2 text-gray-400 hover:bg-white/5 lg:block"
          >
            {sidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>

          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Gym profile */}
        {sidebarOpen && (
          <div className="mx-4 mt-6 rounded-xl border border-white/10 bg-[#181E29] p-3">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-500/15 p-2 text-blue-400">
                <Dumbbell size={20} />
              </div>

              <div>
                <p className="text-sm font-semibold">{gymProfile.gymName}</p>
<p className="text-xs text-gray-500">
  {gymProfile.role === "owner"
    ? "Gym Owner"
    : gymProfile.role === "admin"
      ? "Administrator"
      : gymProfile.role}
</p>
              </div>

              <ChevronDown size={16} className="ml-auto text-gray-500" />
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="mt-8 flex-1 space-y-2 px-3">
          {sidebarOpen && (
            <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
              Workspace
            </p>
          )}

          {navigation.map((item) => {
  const Icon = item.icon;
  const isAvailable = Boolean(item.href);

  const active = Boolean(
    item.href &&
      (pathname === item.href ||
        (item.href !== "/dashboard" &&
          pathname.startsWith(`${item.href}/`)))
  );

  return (
    <button
      key={item.name}
      type="button"
      disabled={!isAvailable}
      onClick={() => {
        if (!item.href) return;

        setMobileOpen(false);
        router.push(item.href);
      }}
      title={
        !sidebarOpen
          ? isAvailable
            ? item.name
            : `${item.name} — Coming Soon`
          : !isAvailable
            ? "Coming Soon"
            : ""
      }
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
        active
          ? "bg-blue-600 text-white shadow-lg shadow-blue-950/40"
          : isAvailable
            ? "text-gray-400 hover:bg-white/5 hover:text-white"
            : "cursor-not-allowed text-gray-600 opacity-60"
      }`}
    >
      <Icon size={19} />
      {sidebarOpen && (
        <span className="flex-1 text-left">{item.name}</span>
      )}
      {sidebarOpen && !isAvailable && (
        <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-600">
          Soon
        </span>
      )}
    </button>
  );
})}

{sidebarOpen && (
  <p className="mb-3 mt-9 px-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
    Management
  </p>
)}

<button
  type="button"
  disabled
  title="AI Assistant — Coming Soon"
  className="flex w-full cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm text-gray-600 opacity-60"
>
  <Zap size={19} />
  {sidebarOpen && (
    <>
      <span className="flex-1 text-left">AI Assistant</span>
      <span className="text-[10px] font-semibold uppercase tracking-wide">
        Soon
      </span>
    </>
  )}
</button>

<button
  type="button"
  onClick={() => {
    router.push("/settings/gym-profile");
    setMobileOpen(false);
  }}
  title={!sidebarOpen ? "Settings" : ""}
  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
    pathname === "/settings/gym-profile"
      ? "bg-blue-600/15 text-blue-400"
      : "text-gray-400 hover:bg-white/5 hover:text-white"
  }`}
>
  <Settings size={19} />
  {sidebarOpen && (
    <span className="flex-1 text-left">Settings</span>
  )}
</button>
        </nav>

        {/* Bottom profile */}
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 font-bold">
              {gymProfile.ownerName.charAt(0).toUpperCase()}
            </div>

            {sidebarOpen && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
  {gymProfile.ownerName}
</p>
<p className="text-xs text-gray-500">
  {gymProfile.role === "owner"
    ? "Gym Owner"
    : gymProfile.role === "admin"
      ? "Administrator"
      : gymProfile.role}
</p>
              </div>
            )}

            {sidebarOpen && (
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                title="Logout"
                className="rounded-lg p-2 text-gray-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
              >
                <LogOut size={19} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div
        className={`min-h-screen transition-all duration-300 ${
          sidebarOpen ? "lg:ml-64" : "lg:ml-20"
        }`}
      >
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/10 bg-[#090B10]/90 px-5 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-white/10 p-2 lg:hidden"
            >
              <Menu size={20} />
            </button>

            <div>
              <h1 className="text-lg font-bold md:text-xl">
  {pathname === "/analytics/revenue"
  ? "Revenue Analytics"
  : pathname === "/analytics/attendance"
  ? "Attendance Analytics"
  : activePage}
</h1>
              <p className="hidden text-xs text-gray-500 sm:block">
                Welcome back! Here's what's happening with your gym.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-5">
            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-[#151922] px-4 py-2 md:flex">
              <Search size={17} className="text-gray-500" />
              <input
                placeholder="Search..."
                className="w-36 bg-transparent text-sm outline-none placeholder:text-gray-500"
              />
              <span className="text-xs text-gray-600">⌘ K</span>
            </div>

            <button className="relative rounded-xl border border-white/10 p-2.5 text-gray-400 hover:text-white">
              <Bell size={19} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-500" />
            </button>

           {lastUpdated && (
  <span
    role="status"
    aria-live="polite"
    className="hidden text-xs text-gray-500 md:block"
  >
    Updated at {lastUpdated}
  </span>
)}

            <button
  onClick={handleDashboardRefresh}
  aria-label={
  isRefreshing ? "Dashboard is refreshing" : "Refresh dashboard"
}
aria-busy={isRefreshing}
  disabled={isRefreshing}
  title={isRefreshing ? "Refreshing dashboard..." : "Refresh dashboard"}
  className="rounded-xl border border-white/10 p-2.5 text-gray-400 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
>
  <RefreshCw
    size={19}
    className={isRefreshing ? "animate-spin" : ""}
  />
</button>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 font-bold">
              {gymProfile.ownerName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Dashboard body */}
        <div className="mx-auto max-w-[1600px] p-5 md:p-8">
          {/* Welcome */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-400">
               {currentDate || "Loading date..."}
              </p>
              <h2 className="mt-2 text-2xl font-bold md:text-3xl">
                Gym Overview <span className="text-blue-500">.</span>
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Here's your gym's performance at a glance.
              </p>
            </div>
<button
  onClick={() => router.push("/members/new")}
  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold shadow-lg shadow-blue-950/40 transition hover:bg-blue-500"
>
              Add New Member
            </button>
          </div>

{/* Quick Actions */}
<section className="mb-8">
  <div className="mb-4">
    <h3 className="text-lg font-semibold text-white">
      Quick Actions
    </h3>
    <p className="mt-1 text-sm text-gray-500">
      Manage your gym operations quickly.
    </p>
  </div>

  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
    <button
      type="button"
      onClick={() => router.push("/members/new")}
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#111722] p-4 text-left transition hover:border-blue-500/50 hover:bg-blue-500/5"
    >
      <div className="rounded-lg bg-blue-500/10 p-2.5 text-blue-400">
        <Users size={20} />
      </div>
      <div>
        <p className="text-sm font-semibold text-white">Add Member</p>
        <p className="mt-1 text-xs text-gray-500">Register member</p>
      </div>
    </button>

    <button
      type="button"
      onClick={() => router.push("/payments/new")}
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#111722] p-4 text-left transition hover:border-emerald-500/50 hover:bg-emerald-500/5"
    >
      <div className="rounded-lg bg-emerald-500/10 p-2.5 text-emerald-400">
        <Wallet size={20} />
      </div>
      <div>
        <p className="text-sm font-semibold text-white">Record Payment</p>
        <p className="mt-1 text-xs text-gray-500">Collect payment</p>
      </div>
    </button>

    <button
      type="button"
      onClick={() => router.push("/expenses/new")}
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#111722] p-4 text-left transition hover:border-red-500/50 hover:bg-red-500/5"
    >
      <div className="rounded-lg bg-red-500/10 p-2.5 text-red-400">
        <Receipt size={20} />
      </div>
      <div>
        <p className="text-sm font-semibold text-white">Add Expense</p>
        <p className="mt-1 text-xs text-gray-500">Track spending</p>
      </div>
    </button>

    <button
      type="button"
      onClick={() => router.push("/membership-plans")}
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#111722] p-4 text-left transition hover:border-purple-500/50 hover:bg-purple-500/5"
    >
      <div className="rounded-lg bg-purple-500/10 p-2.5 text-purple-400">
        <CreditCard size={20} />
      </div>
      <div>
        <p className="text-sm font-semibold text-white">Membership Plans</p>
        <p className="mt-1 text-xs text-gray-500">Manage plans</p>
      </div>
    </button>

    <button
      type="button"
      onClick={() => router.push("/members")}
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#111722] p-4 text-left transition hover:border-amber-500/50 hover:bg-amber-500/5"
    >
      <div className="rounded-lg bg-amber-500/10 p-2.5 text-amber-400">
        <RefreshCw size={20} />
      </div>
      <div>
        <p className="text-sm font-semibold text-white">Renewals</p>
        <p className="mt-1 text-xs text-gray-500">Manage members</p>
      </div>
    </button>
  </div>
</section>

{dashboardError && (
  <div 
  role="alert"
  aria-live="assertive"
  className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
    <button
  onClick={() => setDashboardRetry((current) => current + 1)}
  disabled={isRefreshing}
  title={isRefreshing ? "Retrying dashboard..." : "Try again"}
  className="YOUR_EXISTING_CLASS_NAME"
>
  {isRefreshing ? "Retrying..." : "Try Again"}
</button>
    <div className="flex items-start gap-3">
      <Activity className="mt-0.5 text-red-400" size={20} />

      <div>
        <p className="text-sm font-semibold text-red-400">
          Dashboard data could not be loaded
        </p>

        <p className="mt-1 text-xs text-gray-400">
         {dashboardError}
         </p>
      </div>
    </div>
  </div>
)}
          

{/* Stats */}
<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
  {isDashboardLoading ? (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading dashboard statistics"
    >
      {Array.from({ length: 7 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-white/10 bg-[#151922] p-5"
        >
          <div className="h-10 w-10 rounded-xl bg-white/10" />
          <div className="mt-5 h-3 w-28 rounded bg-white/10" />
          <div className="mt-3 h-7 w-20 rounded bg-white/10" />
          <div className="mt-3 h-3 w-36 rounded bg-white/5" />
        </div>
      ))}
    </div>
  ) : (
    stats.map((stat) => {
      const Icon = stat.icon;

      return (
        <div
          key={stat.title}
          className="rounded-2xl border border-white/10 bg-[#151922] p-5 transition hover:border-blue-500/30"
        >
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
              <Icon size={22} />
            </div>
            <span className="text-xs font-semibold text-green-400">
              {stat.change}
            </span>
          </div>

          <p className="mt-5 text-sm text-gray-400">{stat.title}</p>
          <h3 className="mt-2 text-2xl font-bold">{stat.value}</h3>
          <p className="mt-2 text-xs text-gray-500">{stat.description}</p>
        </div>
      );
    })
  )}
</div>

          {/* Analytics */}
          <div className="mt-8 grid gap-6 xl:grid-cols-3">
            {/* Revenue chart */}
            <div className="rounded-2xl border border-white/10 bg-[#151922] p-6 xl:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold">Revenue Overview</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Monthly revenue performance
                  </p>
                </div>

                <div className="relative">
  <button
    type="button"
    onClick={() => setShowChartRangeMenu((open) => !open)}
    className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-400 transition hover:border-blue-500/40 hover:text-white"
  >
    Last {chartRange} months
    <ChevronDown size={14} />
  </button>

  {showChartRangeMenu && (
    <div className="absolute right-0 top-full z-30 mt-2 min-w-36 rounded-xl border border-white/10 bg-[#111722] p-1 shadow-xl">
      {[6, 12].map((range) => (
        <button
          key={range}
          type="button"
          onClick={() => {
            setChartRange(range as 6 | 12);
            setShowChartRangeMenu(false);
          }}
          className={`w-full rounded-lg px-3 py-2 text-left text-xs transition ${
            chartRange === range
              ? "bg-blue-500/15 text-blue-300"
              : "text-gray-400 hover:bg-white/5 hover:text-white"
          }`}
        >
          Last {range} months
        </button>
      ))}
    </div>
  )}
</div>
              </div>

              {/* Chart legend */}
<div className="mt-6 flex flex-wrap gap-5 text-xs text-gray-400">
  <div className="flex items-center gap-2">
    <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
    Revenue
  </div>

  <div className="flex items-center gap-2">
    <span className="h-2.5 w-2.5 rounded-sm bg-orange-500" />
    Expenses
  </div>

  <div className="flex items-center gap-2">
    <span className="h-2.5 w-2.5 rounded-sm bg-green-500" />
    Net Profit
  </div>
</div>

{/* Monthly comparison chart */}
<div className="mt-6 flex items-end justify-between gap-2">
  {chartMonths.slice(-chartRange).map((month, visibleIndex) => {
    const index =
      chartMonths.length - Math.min(chartRange, chartMonths.length) + visibleIndex;
    const maxValue = Math.max(
      1,
      ...monthlyRevenueData.map((value, i) =>
        Math.max(
          value,
          monthlyExpenseData[i],
          Math.abs(monthlyProfitData[i])
        )
      )
    );

    const getHeight = (value: number) =>
      Math.max(0, (Math.abs(value) / maxValue) * 100);

    return (
      <div
        key={month + index}
        className="flex min-w-0 flex-1 flex-col items-center gap-3"
      >
        <div className="flex h-48 w-full items-end justify-center gap-1">
          <div
            title={`Revenue: ₹${monthlyRevenueData[index].toLocaleString("en-IN")}`}
            className="w-1/3 rounded-t-sm bg-blue-500 transition hover:opacity-75"
            style={{
              height: `${getHeight(monthlyRevenueData[index])}%`,
            }}
          />

          <div
            title={`Expenses: ₹${monthlyExpenseData[index].toLocaleString("en-IN")}`}
            className="w-1/3 rounded-t-sm bg-orange-500 transition hover:opacity-75"
            style={{
              height: `${getHeight(monthlyExpenseData[index])}%`,
            }}
          />

          <div
            title={`Net Profit: ₹${monthlyProfitData[index].toLocaleString("en-IN")}`}
            className={`w-1/3 rounded-t-sm transition hover:opacity-75 ${
              monthlyProfitData[index] >= 0
                ? "bg-green-500"
                : "bg-red-500"
            }`}
            style={{
              height: `${getHeight(monthlyProfitData[index])}%`,
            }}
          />
        </div>

        <span className="text-[10px] text-gray-500 md:text-xs">
          {month}
        </span>
      </div>
    );
  })}
</div>
            </div>

            {/* Membership distribution */}
            <div className="rounded-2xl border border-white/10 bg-[#151922] p-6">
              <h3 className="text-lg font-bold">Membership Overview</h3>
              <p className="mt-1 text-sm text-gray-500">
                Current membership status
              </p>

              <div className="mx-auto mt-8 flex h-44 w-44 items-center justify-center rounded-full border-[18px] border-blue-500 border-b-green-500 border-r-purple-500">
                <div className="text-center">
                  <p className="text-3xl font-bold">
  {membershipBreakdown.reduce((total, item) => total + item.value, 0)}
</p>
                  <p className="text-xs text-gray-500">Active Members</p>
                </div>
              </div>

              <div className="mt-8 space-y-4">
                {membershipBreakdown.map((item) => (
  <div
    key={item.label}
    className="flex items-center justify-between"
  >
    <div className="flex items-center gap-2 text-sm text-gray-400">
      <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
      {item.label}
    </div>

    <span className="text-sm font-semibold">{item.value}</span>
  </div>
))}
              </div>
            </div>
          </div>

          {/* Activity and renewals */}
          <div className="mt-8 grid gap-6 xl:grid-cols-3">
            {/* Recent activity */}
            <div className="rounded-2xl border border-white/10 bg-[#151922] p-6 xl:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">Recent Activity</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Latest activity from your gym
                  </p>
                </div>

                <button
  onClick={() => router.push("/activity")}
  className="text-sm font-semibold text-blue-400 hover:text-blue-300"
>
  View all
</button>
              </div>

<div className="mt-5 flex flex-wrap gap-2">
  {(["all", "members", "payments"] as const).map((filter) => (
    <button
      key={filter}
      type="button"
      onClick={() => setActivityFilter(filter)}
      className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize transition-colors ${
        activityFilter === filter
          ? "bg-blue-500 text-white"
          : "border border-white/10 bg-white/[0.03] text-gray-400 hover:bg-white/[0.08] hover:text-white"
      }`}
    >
      {filter === "all"
        ? "All"
        : filter === "members"
        ? "Members"
        : "Payments"}
    </button>
  ))}
</div>

<div className="mt-3 flex flex-wrap gap-2">
  {([
    { value: "all", label: "All Time" },
    { value: "today", label: "Today" },
    { value: "7days", label: "Last 7 Days" },
    { value: "30days", label: "Last 30 Days" },
  ] as const).map((filter) => (
    <button
      key={filter.value}
      type="button"
      onClick={() => setActivityDateFilter(filter.value)}
      className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
        activityDateFilter === filter.value
          ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30"
          : "border border-white/10 bg-white/[0.03] text-gray-400 hover:text-white"
      }`}
    >
      {filter.label}
    </button>
  ))}
</div>

<div className="mt-4 flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
  <span className="text-xs text-gray-400">
    Matching activities
  </span>

  <span className="text-sm font-bold text-cyan-400">
    {filteredActivities.length}
  </span>
</div>

              <div className="mt-6 divide-y divide-white/5">
                {isDashboardLoading ? (
  <div className="space-y-5 py-4">
    {Array.from({ length: 4 }).map((_, index) => (
      <div key={index} className="flex animate-pulse items-center gap-3">
        <div className="h-11 w-11 rounded-xl bg-white/10" />

        <div className="flex-1">
          <div className="h-3 w-32 rounded bg-white/10" />
          <div className="mt-2 h-3 w-24 rounded bg-white/5" />
        </div>

        <div className="h-4 w-16 rounded bg-white/10" />
      </div>
    ))}
  </div>
) : filteredActivities.length === 0 ? (

  <div className="py-10 text-center">
  <Activity className="mx-auto text-gray-600" size={30} />

  <p className="mt-3 text-sm font-medium text-gray-400">
    {activityFilter === "members"
      ? "No member activity found"
      : activityFilter === "payments"
      ? "No payment activity found"
      : "No recent activity"}
  </p>

  <p className="mt-1 text-xs text-gray-500">
    {activityDateFilter === "today"
      ? "No matching activity recorded today."
      : activityDateFilter === "7days"
      ? "No matching activity in the last 7 days."
      : activityDateFilter === "30days"
      ? "No matching activity in the last 30 days."
      : "New activity will appear here automatically."}
  </p>

  {(activityFilter !== "all" || activityDateFilter !== "all") && (
    <button
      type="button"
      onClick={() => {
        setActivityFilter("all");
        setActivityDateFilter("all");
      }}
      className="mt-4 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-400 transition hover:bg-cyan-500/20"
    >
      Clear Filters
    </button>
  )}
</div>
) : (
    filteredActivities.map((activity) => (
  <button
    key={activity.id}
    type="button"
    onClick={() => router.push(activity.href)}
    className="flex w-full items-center gap-3 py-4 text-left transition-colors hover:bg-white/[0.03] focus:outline-none focus:ring-1 focus:ring-blue-500/50 rounded-lg"
  >
      <div
  className={`rounded-xl p-3 ${
    activity.id.startsWith("payment-")
      ? "bg-emerald-500/10 text-emerald-400"
      : "bg-blue-500/10 text-blue-400"
  }`}
>
  {activity.id.startsWith("payment-") ? (
    <CreditCard size={20} />
  ) : (
    <UserRound size={20} />
  )}
</div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">
          {activity.name}
        </p>
        <p className="mt-1 truncate text-xs text-gray-500">
          {activity.action}
        </p>
        {activity.paymentStatus && (
  <span
    className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
      ["paid", "success", "successful", "completed"].includes(
        activity.paymentStatus
      )
        ? "bg-emerald-500/10 text-emerald-400"
        : activity.paymentStatus === "pending"
        ? "bg-amber-500/10 text-amber-400"
        : activity.paymentStatus === "failed"
        ? "bg-red-500/10 text-red-400"
        : "bg-gray-500/10 text-gray-400"
    }`}
  >
    {activity.paymentStatus}
  </span>
)}
      </div>

      <div className="text-right">
        <p className="text-sm font-semibold">{activity.amount}</p>
        <p className="mt-1 text-xs text-gray-500">
          {activity.time}
        </p>
      </div>
    </button>
  ))
)}
              </div>
            </div>

            {/* Renewals */}
            <div className="rounded-2xl border border-white/10 bg-[#151922] p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">Upcoming Renewals</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Memberships expiring soon
                  </p>
                </div>
                <CalendarDays className="text-blue-400" size={21} />
              </div>

              <div className="mt-6 space-y-5">
                {isDashboardLoading ? (
  <div className="space-y-5 py-4">
    {Array.from({ length: 4 }).map((_, index) => (
      <div
        key={index}
        className="flex animate-pulse items-center justify-between gap-3"
      >
        <div className="flex-1">
          <div className="h-3 w-28 rounded bg-white/10" />
          <div className="mt-2 h-3 w-20 rounded bg-white/5" />
        </div>

        <div className="h-3 w-16 rounded bg-white/10" />
      </div>
    ))}
  </div>
) : renewals.length === 0 ? (
  <div className="py-8 text-center">
    <CalendarDays className="mx-auto text-gray-600" size={30} />
    <p className="mt-3 text-sm font-medium text-gray-400">
      No upcoming renewals
    </p>
    <p className="mt-1 text-xs text-gray-500">
      Memberships expiring in the next 30 days will appear here.
    </p>
  </div>
) : (
  renewals.map((renewal) => (
    <div
      key={renewal.id}
      className="flex items-center justify-between gap-2"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">
          {renewal.name}
        </p>
        <p className="mt-1 truncate text-xs text-gray-500">
          {renewal.plan}
        </p>
      </div>

      <span
        className={`whitespace-nowrap text-xs font-semibold ${renewal.color}`}
      >
        {renewal.date}
      </span>
    </div>
  ))
)}
              </div>

              <button
  type="button"
  onClick={() => router.push("/members")}
  className="mt-7 w-full rounded-xl border border-white/10 py-3 text-sm font-semibold text-gray-300 transition hover:border-blue-500/40 hover:bg-blue-500/5 hover:text-blue-400"
>
  View All Members & Renewals
</button>
            </div>
          </div>

          {/* AI insight */}
          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-blue-500/20 bg-gradient-to-r from-blue-950/50 to-[#151922] p-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-blue-500/15 p-3 text-blue-400">
                <Zap size={25} />
              </div>

              <div>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
  AI-powered business insights are coming soon. GymOS will
  help identify membership trends, retention risks, and
  opportunities to grow your gym.
</p>
              </div>
            </div>

            <button
  disabled
  title="AI Assistant is coming soon"
  className="flex shrink-0 cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-blue-600/50 px-5 py-3 text-sm font-semibold text-white/60"
>
  Coming Soon <Zap size={16} />
</button>
              
            
          </div>

          <footer className="mt-10 border-t border-white/10 py-6 text-center text-xs text-gray-600">
            © 2026 GymOS. Run Smarter. Grow Stronger.
          </footer>
        </div>
      </div>
      {/* Payment Alerts */}
      <section className="mt-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">
            Payment Alerts
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Track outstanding and failed transactions.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

          {/* Pending Payments */}
          <button
            type="button"
            onClick={() => router.push("/payments/pending")}
            className="group rounded-2xl border border-yellow-500/20 bg-[#111722] p-5 text-left transition hover:border-yellow-400/50 hover:bg-[#151e2b] focus:outline-none focus:ring-2 focus:ring-yellow-400"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-400">
                  Pending Payments
                </p>
                <h3 className="mt-2 text-3xl font-bold text-white">
                  {paymentAlerts.pendingCount}
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Outstanding transactions
                </p>
              </div>

              <div className="rounded-xl bg-yellow-500/10 p-3">
                <Wallet className="h-6 w-6 text-yellow-400" />
              </div>
            </div>

            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="text-xs text-gray-500">
                Pending Amount
              </p>
              <p className="mt-1 text-xl font-semibold text-yellow-400">
                {new Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: "INR",
                  maximumFractionDigits: 0,
                }).format(paymentAlerts.pendingAmount)}
              </p>
            </div>

            <p className="mt-4 text-xs text-gray-400 group-hover:text-yellow-400">
              View pending payments →
            </p>
          </button>

          {/* Failed Payments */}
          <button
            type="button"
            onClick={() => router.push("/payments/pending")}
            className="group rounded-2xl border border-red-500/20 bg-[#111722] p-5 text-left transition hover:border-red-400/50 hover:bg-[#151e2b] focus:outline-none focus:ring-2 focus:ring-red-400"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-400">
                  Failed Payments
                </p>
                <h3 className="mt-2 text-3xl font-bold text-white">
                  {paymentAlerts.failedCount}
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Failed transactions
                </p>
              </div>

              <div className="rounded-xl bg-red-500/10 p-3">
                <AlertTriangle className="h-6 w-6 text-red-400" />
              </div>
            </div>

            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="text-xs text-gray-500">
                Failed Amount
              </p>
              <p className="mt-1 text-xl font-semibold text-red-400">
                {new Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: "INR",
                  maximumFractionDigits: 0,
                }).format(paymentAlerts.failedAmount)}
              </p>
            </div>

            <p className="mt-4 text-xs text-gray-400 group-hover:text-red-400">
              Review failed payments →
            </p>
          </button>

        </div>
      </section>

      {/* Membership Alerts */}
      <div className="mt-6">
        {dashboardGymId && (
        <MembershipAlerts gymId={dashboardGymId} />
        )}
      </div>
    </main>
  );
}
