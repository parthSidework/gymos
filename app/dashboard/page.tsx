"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  getISTDateParts,
  getISTDateString,
  getISTMonthDateString,
} from "@/lib/date-utils";
import MembershipAlerts from "./components/MembershipAlerts";
import {
  Activity,
  ArrowRight,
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
  { name: "Trainers", href: "/trainers", icon: Dumbbell },
  { name: "Leads & CRM", href: "/leads", icon: TrendingUp },
{
  name: "CRM Analytics",
  href: "/leads/analytics",
  icon: BarChart3,
},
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
{
  name: "AI Usage Analytics",
  href: "/analytics/ai",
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
  // Global dashboard search
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
  {
    id: string;
    full_name: string;
    email: string | null;
    phone: string | null;
  }[]
>([]);
const [searchLoading, setSearchLoading] = useState(false);
const [selectedSearchIndex, setSelectedSearchIndex] = useState(0);
const searchInputRef = useRef<HTMLInputElement | null>(null);

  // AI Business Insights
const [aiInsights, setAiInsights] = useState("");
const [aiInsightsLoading, setAiInsightsLoading] = useState(false);
const [aiInsightsError, setAiInsightsError] = useState("");
const [aiInsightsProvider, setAiInsightsProvider] = useState("");

  useEffect(() => {
  setCurrentDate(
    new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    })
  );
}, []);

// Open dashboard search with Ctrl+K / Cmd+K
useEffect(() => {
  function handleSearchShortcut(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      setSearchOpen(true);
    }

    if (event.key === "Escape") {
      setSearchOpen(false);
    }
  }

  window.addEventListener("keydown", handleSearchShortcut);

  return () => {
    window.removeEventListener("keydown", handleSearchShortcut);
  };
}, []);

useEffect(() => {
  if (searchOpen) {
    setTimeout(() => searchInputRef.current?.focus(), 50);
  } else {
    setSearchQuery("");
    setSearchResults([]);
    setSelectedSearchIndex(0);
  }
}, [searchOpen]);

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

const [notificationsOpen, setNotificationsOpen] = useState(false);
const [notificationsRead, setNotificationsRead] = useState(false);

const notificationCount =
  renewals.length +
  paymentAlerts.pendingCount +
  paymentAlerts.failedCount;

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

// Current Indian calendar date (IST)
const { year: istYear, month: istMonth, day: istDay } =
  getISTDateParts();

const now = new Date(istYear, istMonth, istDay);

// IST reporting boundaries
const currentMonthStart = getISTMonthDateString(0);
const nextMonthStart = getISTMonthDateString(1);
const last12MonthsStart = getISTMonthDateString(-11);
const todayIST = getISTDateString();

// Today's attendance boundaries in IST, converted to UTC
const attendanceStartIST =
  new Date(Date.UTC(istYear, istMonth, istDay) - 5.5 * 60 * 60 * 1000);

const attendanceEndIST =
  new Date(Date.UTC(istYear, istMonth, istDay + 1) - 5.5 * 60 * 60 * 1000);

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
  todayAttendanceResult,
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
  p_start_date: last12MonthsStart,
  p_end_date: nextMonthStart,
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
  .gte("expense_date", last12MonthsStart)
  .lt("expense_date", nextMonthStart),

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
  .gte("end_date", todayIST)
.lte(
  "end_date",
  getISTDateString(
    new Date(Date.UTC(istYear, istMonth, istDay + 30))
  )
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

  // 10. Today's attendance count (IST)
  supabase
    .from("attendance")
    .select("id", { count: "exact", head: true })
    .eq("gym_id", gymId)
    .gte("check_in_at", attendanceStartIST.toISOString())
    .lt("check_in_at", attendanceEndIST.toISOString()),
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
if (todayAttendanceResult.error) {
  console.error(
    "TODAY'S ATTENDANCE QUERY FAILED:",
    todayAttendanceResult.error
  );
  throw todayAttendanceResult.error;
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
  const [revenueYear, revenueMonth] = item.month_start
    .split("-")
    .map(Number);

  return revenueYear === istYear && revenueMonth - 1 === istMonth;
})
  .reduce(
    (total: number, item: RevenueChartItem) =>
      total + Number(item.total_revenue),
    0
  );

// Current month financial performance
const monthlyExpenses = (expensesResult.data || [])
  .filter(
    (expense: {
      amount: number | string;
      expense_date: string;
    }) =>
      expense.expense_date >= currentMonthStart &&
      expense.expense_date < nextMonthStart
  )
  .reduce(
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

const currentMonthIndex = istYear * 12 + istMonth;
const firstMonthIndex = currentMonthIndex - 11;

(expensesResult.data || []).forEach(
  (expense: {
    amount: number | string;
    expense_date: string;
  }) => {
    const [expenseYear, expenseMonth] = expense.expense_date
      .split("-")
      .map(Number);

    const expenseMonthIndex =
      expenseYear * 12 + expenseMonth - 1;

    const monthIndex = expenseMonthIndex - firstMonthIndex;

    if (monthIndex >= 0 && monthIndex < 12) {
      monthlyExpenseTotals[monthIndex] += Number(expense.amount);
    }
  }
);

const monthlyTotals = Array(12).fill(0);

// Generate Indian calendar month labels
const months = Array.from({ length: 12 }, (_, index) => {
  const date = new Date(
    Date.UTC(istYear, istMonth - 11 + index, 1)
  );

  return date.toLocaleString("en-IN", {
    month: "short",
    timeZone: "UTC",
  });
});

// Group monthly paid revenue
revenueItems.forEach((item: RevenueChartItem) => {
  const [revenueYear, revenueMonth] = item.month_start
    .split("-")
    .map(Number);

  const revenueMonthIndex =
    revenueYear * 12 + revenueMonth - 1;

  const monthIndex = revenueMonthIndex - firstMonthIndex;

  if (monthIndex >= 0 && monthIndex < 12) {
    monthlyTotals[monthIndex] = Number(item.total_revenue);
  }
});

revenueItems.forEach((item: RevenueChartItem) => {
  const [revenueYear, revenueMonth] = item.month_start
    .split("-")
    .map(Number);

  const revenueMonthIndex =
    revenueYear * 12 + revenueMonth - 1;

  const monthIndex = revenueMonthIndex - firstMonthIndex;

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
      timeZone: "Asia/Kolkata",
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
      timeZone: "Asia/Kolkata",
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
  const [expiryYear, expiryMonth, expiryDay] =
  membership.end_date.split("-").map(Number);

const expiryDate = Date.UTC(
  expiryYear,
  expiryMonth - 1,
  expiryDay
);

const today = Date.UTC(
  istYear,
  istMonth,
  istDay
);

const daysRemaining = Math.round(
  (expiryDate - today) / (1000 * 60 * 60 * 24)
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
          : new Date(expiryDate).toLocaleDateString("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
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
    timeZone: "Asia/Kolkata",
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
if (stat.title === "Today's Attendance") {
  return {
    ...stat,
    value: String(todayAttendanceResult.count ?? 0),
    change: "Today",
    description: "Members checked in today",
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
  const { year, month, day } = getISTDateParts();

  const startOfToday =
  Date.UTC(year, month, day) - 5.5 * 60 * 60 * 1000;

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

async function generateBusinessInsights() {
  if (aiInsightsLoading) return;

  setAiInsightsLoading(true);
  setAiInsightsError("");

  try {
    const response = await fetch("/api/ai/business-insights", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Unable to generate business insights."
      );
    }

    if (!result.success || !result.insights) {
      throw new Error("AI returned an invalid response.");
    }

    setAiInsights(result.insights);
    setAiInsightsProvider(result.provider || "AI");
  } catch (error) {
    console.error("AI Business Insights UI Error:", error);

    setAiInsightsError(
      error instanceof Error
        ? error.message
        : "Something went wrong. Please try again."
    );
  } finally {
    setAiInsightsLoading(false);
  }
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
  dateCutoff === null ||
  (activity.timestamp >= dateCutoff &&
    activity.timestamp <= Date.now());

    return matchesCategory && matchesDate;
  });

  // Search members within the active gym
useEffect(() => {
  if (!searchOpen || !dashboardGymId || searchQuery.trim().length < 2) {
    setSearchResults([]);
    setSearchLoading(false);
    return;
  }

  let cancelled = false;

  const timer = setTimeout(async () => {
    setSearchLoading(true);

    try {
      const supabase = createClient();
      const term = searchQuery.trim();

      const [nameResult, emailResult, phoneResult] = await Promise.all([
        supabase
          .from("members")
          .select("id, full_name, email, phone")
          .eq("gym_id", dashboardGymId)
          .eq("is_archived", false)
          .ilike("full_name", `%${term}%`)
          .limit(8),

        supabase
          .from("members")
          .select("id, full_name, email, phone")
          .eq("gym_id", dashboardGymId)
          .eq("is_archived", false)
          .ilike("email", `%${term}%`)
          .limit(8),

        supabase
          .from("members")
          .select("id, full_name, email, phone")
          .eq("gym_id", dashboardGymId)
          .eq("is_archived", false)
          .ilike("phone", `%${term}%`)
          .limit(8),
      ]);

      if (nameResult.error) throw nameResult.error;
      if (emailResult.error) throw emailResult.error;
      if (phoneResult.error) throw phoneResult.error;

      const combined = [
        ...(nameResult.data || []),
        ...(emailResult.data || []),
        ...(phoneResult.data || []),
      ];

      const unique = Array.from(
        new Map(combined.map((member) => [member.id, member])).values()
      );

      if (!cancelled) {
        setSearchResults(unique.slice(0, 8));
        setSelectedSearchIndex(0);
      }
    } catch (error) {
      console.error("Dashboard search error:", error);

      if (!cancelled) {
        setSearchResults([]);
      }
    } finally {
      if (!cancelled) {
        setSearchLoading(false);
      }
    }
  }, 300);

  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}, [searchQuery, searchOpen, dashboardGymId]);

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
        <div className="relative flex h-20 shrink-0 items-center justify-between border-b border-white/[0.07] bg-gradient-to-r from-[#10141D] to-[#141B29] px-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-blue-400/20 bg-gradient-to-br from-blue-500 to-blue-700 p-2 shadow-lg shadow-blue-600/20">
  <Dumbbell size={23} className="text-white" />
</div>

            {sidebarOpen && (
              <span className="text-xl font-extrabold tracking-tight text-white">
               Gym<span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">OS</span>
               <span className="ml-1.5 block text-[8px] font-semibold uppercase tracking-[0.28em] text-gray-500">
                Management Suite
  </span>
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
  <div className="group relative mx-3 mt-5 overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#1A2231] via-[#151C29] to-[#111722] p-3.5 shadow-lg shadow-black/10 transition-all duration-300 hover:border-blue-500/25">
    <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-blue-500/[0.07] blur-2xl transition-all duration-500 group-hover:bg-blue-500/[0.13]" />

    <div className="relative flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-400/20 bg-gradient-to-br from-blue-500/20 to-blue-700/10 text-blue-400 shadow-inner">
        <Dumbbell size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">
          {gymProfile.gymName}
        </p>

        <div className="mt-1 flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_7px_rgba(52,211,153,0.5)]" />
          <p className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
            {gymProfile.role === "owner"
              ? "Gym Owner"
              : gymProfile.role === "admin"
                ? "Administrator"
                : gymProfile.role}
          </p>
        </div>
      </div>

      <ChevronDown
        size={15}
        className="shrink-0 text-gray-600 transition-transform duration-300 group-hover:text-blue-400"
      />
    </div>
  </div>
)}

        {/* Navigation */}
        <nav className="gymos-sidebar-scroll mt-8 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3">
          {sidebarOpen && (
            <p className="mb-4 flex items-center gap-2 px-3 pt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-600">
            <span className="h-px w-3 bg-blue-500/50" />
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
      className={`group relative flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-sm font-medium transition-all duration-200 ${
  active
    ? "border-blue-500/20 bg-gradient-to-r from-blue-600/25 via-blue-600/10 to-transparent text-blue-300 shadow-[inset_3px_0_0_0_#3b82f6,0_4px_16px_rgba(37,99,235,0.08)]"
    : isAvailable
      ? "border-transparent text-gray-400 hover:border-white/5 hover:bg-white/[0.06] hover:text-white"
      : "cursor-not-allowed border-transparent text-gray-600 opacity-60"
}`}
    >
      <Icon
  size={19}
  className={`shrink-0 transition-colors duration-200 ${
    active
      ? "text-blue-400"
      : isAvailable
        ? "text-gray-500 group-hover:text-blue-400"
        : "text-gray-700"
  }`}
/>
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
  <p className="mb-4 mt-8 flex items-center gap-2 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-600">
  <span className="h-px w-3 bg-blue-500/50" />
  Management
</p>
)}

<button
  type="button"
  onClick={() => {
    router.push("/ai-assistant");
    setMobileOpen(false);
  }}
  title={!sidebarOpen ? "AI Assistant" : ""}
  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
    pathname === "/ai-assistant"
      ? "bg-blue-600/15 text-blue-400"
      : "text-gray-400 hover:bg-white/5 hover:text-white"
  }`}
>
  <Zap size={19} />
  {sidebarOpen && (
    <>
      <span className="flex-1 text-left">AI Assistant</span>
      <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-blue-400">
        AI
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
<div className="shrink-0 border-t border-white/[0.07] bg-gradient-to-r from-[#10141D] to-[#141B29] p-3">
  <div className="flex items-center gap-3 rounded-xl p-2 transition-colors duration-200 hover:bg-white/[0.04]">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-400/20 bg-gradient-to-br from-blue-500 to-blue-700 text-sm font-bold text-white shadow-lg shadow-blue-600/15">
      {gymProfile.ownerName.charAt(0).toUpperCase()}
    </div>

    {sidebarOpen && (
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-gray-100">
          {gymProfile.ownerName}
        </p>
        <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-gray-500">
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
        aria-label="Logout"
        className="rounded-lg border border-transparent p-2.5 text-gray-500 transition-all duration-200 hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <LogOut size={18} />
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

                {/* Premium Dashboard Topbar */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/[0.07] bg-[#090B10]/95 px-4 shadow-lg shadow-black/10 backdrop-blur-2xl sm:px-5 md:px-8">

          {/* Left: Page Title */}
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-gray-400 transition-all hover:border-blue-500/30 hover:bg-blue-500/10 hover:text-white lg:hidden"
            >
              <Menu size={20} />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-white sm:text-lg md:text-xl">
                {pathname === "/analytics/revenue"
                  ? "Revenue Analytics"
                  : pathname === "/analytics/attendance"
                  ? "Attendance Analytics"
                  : activePage}
              </h1>

              <p className="mt-0.5 hidden truncate text-[11px] text-gray-500 sm:block sm:text-xs">
                Welcome back! Here's what's happening with your gym.
              </p>
            </div>
          </div>

          {/* Right: Dashboard Controls */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3 md:gap-4">

            {/* Functional Search */}
<button
  type="button"
  onClick={() => setSearchOpen(true)}
  aria-label="Open dashboard search"
  className="group hidden h-10 items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#121722] px-3.5 transition-all duration-300 hover:border-blue-500/30 hover:bg-[#151C29] md:flex"
>
  <Search
    size={16}
    className="text-gray-500 transition-colors group-hover:text-blue-400"
  />

  <span className="text-xs text-gray-400">Search...</span>

  <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[10px] font-medium text-gray-500">
    Ctrl K
  </span>
</button>

{/* Mobile Search */}
<button
  type="button"
  onClick={() => setSearchOpen(true)}
  aria-label="Search dashboard"
  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-gray-400 transition hover:border-blue-500/30 hover:text-white md:hidden"
>
  <Search size={18} />
</button>

            {/* Functional Notifications */}
<div className="relative">
  <button
    type="button"
    onClick={() => setNotificationsOpen((previous) => !previous)}
    aria-label={`Notifications${notificationCount > 0 ? `, ${notificationCount} alerts` : ""}`}
    aria-expanded={notificationsOpen}
    className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-200 ${
      notificationsOpen
        ? "border-blue-500/40 bg-blue-500/10 text-blue-300"
        : "border-white/[0.08] bg-white/[0.03] text-gray-400 hover:border-blue-500/30 hover:bg-blue-500/10 hover:text-white"
    }`}
  >
    <Bell size={18} />

    {notificationCount > 0 && !notificationsRead && (
      <>
        <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-[#090B10] bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.7)]" />
        <span className="sr-only">
          {notificationCount} unread notifications
        </span>
      </>
    )}
  </button>

  {notificationsOpen && (
    <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-[#111722] shadow-2xl shadow-black/50">

      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-4">
        <div>
          <h3 className="text-sm font-bold text-white">
            Notifications
          </h3>
          <p className="mt-1 text-[11px] text-gray-500">
            {notificationCount > 0
              ? `${notificationCount} active alerts`
              : "You're all caught up"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {notificationCount > 0 && !notificationsRead && (
            <button
              type="button"
              onClick={() => setNotificationsRead(true)}
              className="text-[10px] font-semibold text-blue-400 transition hover:text-blue-300"
            >
              Mark read
            </button>
          )}

          <button
            type="button"
            onClick={() => setNotificationsOpen(false)}
            aria-label="Close notifications"
            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-white/5 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Notification Content */}
      <div className="max-h-[420px] space-y-2 overflow-y-auto p-3">

        {notificationCount === 0 ? (
          <div className="px-4 py-9 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
              <Bell size={21} />
            </div>

            <p className="text-sm font-semibold text-white">
              All caught up!
            </p>

            <p className="mt-1 text-xs text-gray-500">
              No membership or payment alerts right now.
            </p>
          </div>
        ) : (
          <>
            {/* Membership Renewals */}
            {renewals.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(false);
                  router.push("/members");
                }}
                className="group flex w-full items-start gap-3 rounded-xl border border-yellow-500/10 bg-yellow-500/[0.04] p-3 text-left transition hover:border-yellow-500/25 hover:bg-yellow-500/[0.08]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-yellow-500/10 text-yellow-400">
                  <CalendarDays size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white">
                      Upcoming Renewals
                    </p>

                    <span className="rounded-md bg-yellow-500/10 px-2 py-0.5 text-[10px] font-bold text-yellow-400">
                      {renewals.length}
                    </span>
                  </div>

                  <p className="mt-1 text-[11px] leading-relaxed text-gray-400">
                    {renewals.slice(0, 3).map((member) => member.name).join(", ")}
                    {renewals.length > 3
                      ? ` and ${renewals.length - 3} more`
                      : ""}
                  </p>

                  <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-yellow-400">
                    View members <ArrowRight size={11} />
                  </span>
                </div>
              </button>
            )}

            {/* Pending Payments */}
            {paymentAlerts.pendingCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(false);
                  router.push("/payments/pending");
                }}
                className="group flex w-full items-start gap-3 rounded-xl border border-blue-500/10 bg-blue-500/[0.04] p-3 text-left transition hover:border-blue-500/25 hover:bg-blue-500/[0.08]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                  <CreditCard size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white">
                      Pending Payments
                    </p>

                    <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold text-blue-400">
                      {paymentAlerts.pendingCount}
                    </span>
                  </div>

                  <p className="mt-1 text-[11px] text-gray-400">
                    ₹{paymentAlerts.pendingAmount.toLocaleString("en-IN")} outstanding
                  </p>

                  <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-400">
                    View payments <ArrowRight size={11} />
                  </span>
                </div>
              </button>
            )}

            {/* Failed Payments */}
            {paymentAlerts.failedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(false);
                  router.push("/payments/pending");
                }}
                className="group flex w-full items-start gap-3 rounded-xl border border-red-500/10 bg-red-500/[0.04] p-3 text-left transition hover:border-red-500/25 hover:bg-red-500/[0.08]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                  <AlertTriangle size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white">
                      Failed Payments
                    </p>

                    <span className="rounded-md bg-red-500/10 px-2 py-0.5 text-[10px] font-bold text-red-400">
                      {paymentAlerts.failedCount}
                    </span>
                  </div>

                  <p className="mt-1 text-[11px] text-gray-400">
                    ₹{paymentAlerts.failedAmount.toLocaleString("en-IN")} failed
                  </p>

                  <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-red-400">
                    Review payments <ArrowRight size={11} />
                  </span>
                </div>
              </button>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-white/[0.07] px-4 py-3">
        <p className="text-center text-[10px] text-gray-600">
          GymOS · Live business alerts
        </p>
      </div>
    </div>
  )}
</div>

            {/* Last Updated */}
            {lastUpdated && (
              <div
                role="status"
                aria-live="polite"
                className="hidden flex-col items-end gap-0.5 xl:flex"
              >
                <span className="text-[10px] font-medium uppercase tracking-wider text-gray-600">
                  Last synced
                </span>
                <span className="text-xs font-medium text-gray-400">
                  {lastUpdated}
                </span>
              </div>
            )}

            {/* Refresh */}
            <button
              type="button"
              onClick={handleDashboardRefresh}
              aria-label={
                isRefreshing ? "Dashboard is refreshing" : "Refresh dashboard"
              }
              aria-busy={isRefreshing}
              disabled={isRefreshing}
              title={isRefreshing ? "Refreshing dashboard..." : "Refresh dashboard"}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-gray-400 transition-all duration-200 hover:border-blue-500/30 hover:bg-blue-500/10 hover:text-blue-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={isRefreshing ? "animate-spin" : ""}
              />
            </button>

            {/* Profile Avatar */}
            <div
              title={gymProfile.ownerName}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-400/30 bg-gradient-to-br from-blue-500 to-blue-700 text-sm font-bold text-white shadow-lg shadow-blue-900/20 ring-2 ring-blue-500/10"
            >
              {gymProfile.ownerName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Dashboard body */}
        <div className="mx-auto max-w-[1600px] p-5 md:p-8">

                    {/* Premium Welcome Section */}
          <section className="group relative mb-8 overflow-hidden rounded-3xl border border-blue-500/15 bg-gradient-to-br from-[#151F32] via-[#101827] to-[#0D121D] p-6 shadow-xl shadow-black/20 md:p-8">
            {/* Ambient background effects */}
            <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl transition-opacity duration-500 group-hover:bg-blue-500/15" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-cyan-500/[0.06] blur-3xl" />

            <div className="relative flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-300">
                    GymOS Workspace
                  </span>
                </div>

                <p className="text-sm font-medium text-gray-400">
                  {currentDate || "Loading date..."}
                </p>

                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                  Gym Overview
                  <span className="text-blue-400">.</span>
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-6 text-gray-400 md:text-base">
                  Welcome to your command center. Monitor performance,
                  manage operations, and grow your fitness business.
                </p>
              </div>

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => router.push("/members/new")}
                  className="group/button inline-flex w-full items-center justify-center gap-3 rounded-xl border border-blue-400/30 bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-950/40 transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300/50 hover:from-blue-500 hover:to-cyan-500 hover:shadow-blue-500/20 sm:w-auto"
                >
                  <Users size={18} />
                  Add New Member
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-300 group-hover/button:translate-x-1"
                  />
                </button>

                <p className="mt-2 text-center text-[10px] text-gray-500">
                  Grow your gym community
                </p>
              </div>
            </div>
          </section>

          {/* Premium Quick Actions */}
          <section className="mb-9">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 shadow-[0_0_7px_rgba(96,165,250,0.7)]" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">
                    Workspace Tools
                  </span>
                </div>
                <h3 className="text-xl font-bold tracking-tight text-white">
                  Quick Actions
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Essential tools to manage your gym operations.
                </p>
              </div>

              <span className="rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                5 Shortcuts
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {/* Add Member */}
              <button
                type="button"
                onClick={() => router.push("/members/new")}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#151E2D] to-[#101620] p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-950/20"
              >
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-blue-500/[0.06] blur-2xl transition-all duration-300 group-hover:bg-blue-500/[0.14]" />
                <div className="relative">
                  <div className="mb-5 flex items-center justify-between">
                    <div className="rounded-xl border border-blue-400/15 bg-blue-500/10 p-3 text-blue-400 transition-transform duration-300 group-hover:scale-110">
                      <Users size={21} />
                    </div>
                    <ArrowRight size={17} className="text-gray-600 transition-all duration-300 group-hover:translate-x-1 group-hover:text-blue-400" />
                  </div>
                  <p className="text-sm font-bold text-white">Add Member</p>
                  <p className="mt-1.5 text-xs text-gray-500">Register a new member</p>
                </div>
              </button>

              {/* Record Payment */}
              <button
                type="button"
                onClick={() => router.push("/payments/new")}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#151E2D] to-[#101620] p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-950/20"
              >
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-emerald-500/[0.06] blur-2xl transition-all duration-300 group-hover:bg-emerald-500/[0.14]" />
                <div className="relative">
                  <div className="mb-5 flex items-center justify-between">
                    <div className="rounded-xl border border-emerald-400/15 bg-emerald-500/10 p-3 text-emerald-400 transition-transform duration-300 group-hover:scale-110">
                      <Wallet size={21} />
                    </div>
                    <ArrowRight size={17} className="text-gray-600 transition-all duration-300 group-hover:translate-x-1 group-hover:text-emerald-400" />
                  </div>
                  <p className="text-sm font-bold text-white">Record Payment</p>
                  <p className="mt-1.5 text-xs text-gray-500">Collect member payments</p>
                </div>
              </button>

              {/* Add Expense */}
              <button
                type="button"
                onClick={() => router.push("/expenses/new")}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#151E2D] to-[#101620] p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-red-500/40 hover:shadow-lg hover:shadow-red-950/20"
              >
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-red-500/[0.06] blur-2xl transition-all duration-300 group-hover:bg-red-500/[0.14]" />
                <div className="relative">
                  <div className="mb-5 flex items-center justify-between">
                    <div className="rounded-xl border border-red-400/15 bg-red-500/10 p-3 text-red-400 transition-transform duration-300 group-hover:scale-110">
                      <Receipt size={21} />
                    </div>
                    <ArrowRight size={17} className="text-gray-600 transition-all duration-300 group-hover:translate-x-1 group-hover:text-red-400" />
                  </div>
                  <p className="text-sm font-bold text-white">Add Expense</p>
                  <p className="mt-1.5 text-xs text-gray-500">Track business spending</p>
                </div>
              </button>

              {/* Membership Plans */}
              <button
                type="button"
                onClick={() => router.push("/membership-plans")}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#151E2D] to-[#101620] p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/40 hover:shadow-lg hover:shadow-purple-950/20"
              >
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-purple-500/[0.06] blur-2xl transition-all duration-300 group-hover:bg-purple-500/[0.14]" />
                <div className="relative">
                  <div className="mb-5 flex items-center justify-between">
                    <div className="rounded-xl border border-purple-400/15 bg-purple-500/10 p-3 text-purple-400 transition-transform duration-300 group-hover:scale-110">
                      <CreditCard size={21} />
                    </div>
                    <ArrowRight size={17} className="text-gray-600 transition-all duration-300 group-hover:translate-x-1 group-hover:text-purple-400" />
                  </div>
                  <p className="text-sm font-bold text-white">Membership Plans</p>
                  <p className="mt-1.5 text-xs text-gray-500">Manage pricing and plans</p>
                </div>
              </button>

              {/* Renewals */}
              <button
                type="button"
                onClick={() => router.push("/members")}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#151E2D] to-[#101620] p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-950/20"
              >
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-500/[0.06] blur-2xl transition-all duration-300 group-hover:bg-amber-500/[0.14]" />
                <div className="relative">
                  <div className="mb-5 flex items-center justify-between">
                    <div className="rounded-xl border border-amber-400/15 bg-amber-500/10 p-3 text-amber-400 transition-transform duration-300 group-hover:scale-110">
                      <RefreshCw size={21} />
                    </div>
                    <ArrowRight size={17} className="text-gray-600 transition-all duration-300 group-hover:translate-x-1 group-hover:text-amber-400" />
                  </div>
                  <p className="text-sm font-bold text-white">Renewals</p>
                  <p className="mt-1.5 text-xs text-gray-500">Manage member renewals</p>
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
          

          {/* Premium Dashboard Statistics */}
          <section>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">
                  Performance Snapshot
                </p>
                <h3 className="mt-1 text-xl font-bold tracking-tight text-white">
                  Gym Statistics
                </h3>
              </div>
              <span className="rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                Live Overview
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {isDashboardLoading ? (
                <div
                  role="status"
                  aria-live="polite"
                  aria-label="Loading dashboard statistics"
                  className="col-span-full grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
                >
                  {Array.from({ length: 7 }).map((_, index) => (
                    <div
                      key={index}
                      className="animate-pulse rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#151E2D] to-[#101620] p-5"
                    >
                      <div className="h-11 w-11 rounded-xl bg-white/10" />
                      <div className="mt-6 h-3 w-28 rounded bg-white/10" />
                      <div className="mt-3 h-8 w-24 rounded bg-white/10" />
                      <div className="mt-3 h-3 w-36 rounded bg-white/[0.05]" />
                    </div>
                  ))}
                </div>
              ) : (
                stats.map((stat) => {
                  const Icon = stat.icon;

                  return (
                    <div
  key={stat.title}
  role={stat.title === "Today's Attendance" ? "link" : undefined}
  tabIndex={stat.title === "Today's Attendance" ? 0 : undefined}
  onClick={
    stat.title === "Today's Attendance"
      ? () => router.push("/attendance")
      : undefined
  }
  onKeyDown={(event) => {
    if (
      stat.title === "Today's Attendance" &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      router.push("/attendance");
    }
  }}
  aria-label={
    stat.title === "Today's Attendance"
      ? "View today's attendance"
      : undefined
  }
  className={`group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#172131] via-[#131B29] to-[#101620] p-5 shadow-lg shadow-black/10 transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/30 hover:shadow-xl hover:shadow-blue-950/20 ${
    stat.title === "Today's Attendance"
      ? "cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
      : ""
  }`}
>
                      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-blue-500/[0.045] blur-3xl transition-all duration-500 group-hover:bg-blue-500/[0.12]" />

                      <div className="relative flex items-start justify-between gap-3">
                        <div className="rounded-xl border border-blue-400/15 bg-gradient-to-br from-blue-500/15 to-blue-600/5 p-3 text-blue-400 shadow-inner transition-transform duration-300 group-hover:scale-110">
                          <Icon size={22} />
                        </div>

                        <span className="max-w-[55%] rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-right text-[10px] font-semibold text-gray-400">
                          {stat.change}
                        </span>
                      </div>

                      <div className="relative mt-6">
                        <p className="text-xs font-medium tracking-wide text-gray-400">
                          {stat.title}
                        </p>

                        <h3 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-white">
                          {stat.value}
                        </h3>

                        <p className="mt-2 text-xs leading-5 text-gray-500">
                          {stat.description}
                        </p>
                      </div>

                      <div className="pointer-events-none absolute bottom-0 left-5 right-5 h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Analytics */}
          <div className="mt-8 grid gap-6 xl:grid-cols-3">
            {/* Revenue chart */}
            <div className="group relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#172131] via-[#131B29] to-[#101620] p-5 shadow-xl shadow-black/10 transition-all duration-300 hover:border-blue-500/20 sm:p-6 xl:col-span-2">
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
<div className="mt-6 rounded-2xl border border-white/[0.06] bg-black/20 px-3 pb-4 pt-5 sm:px-5">
  <div className="flex items-end justify-between gap-2"></div>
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
        <div className="flex h-48 w-full items-end justify-center gap-1.5 sm:h-52">
          <div
            title={`Revenue: ₹${monthlyRevenueData[index].toLocaleString("en-IN")}`}
            className="w-1/3 rounded-t-md bg-gradient-to-t from-blue-700 to-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.15)] transition-all duration-300 hover:brightness-125"
            style={{
              height: `${getHeight(monthlyRevenueData[index])}%`,
            }}
          />

          <div
            title={`Expenses: ₹${monthlyExpenseData[index].toLocaleString("en-IN")}`}
            className="w-1/3 rounded-t-md bg-gradient-to-t from-orange-700 to-orange-400 transition-all duration-300 hover:brightness-125"
            style={{
              height: `${getHeight(monthlyExpenseData[index])}%`,
            }}
          />

          <div
            title={`Net Profit: ₹${monthlyProfitData[index].toLocaleString("en-IN")}`}
            className={`w-1/3 rounded-t-md shadow-sm transition-all duration-300 hover:brightness-125 ${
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
            <div className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#172131] via-[#131B29] to-[#101620] p-5 shadow-xl shadow-black/10 sm:p-6">
              <h3 className="text-lg font-bold">Membership Overview</h3>
              <p className="mt-1 text-sm text-gray-500">
                Current membership status
              </p>

              <div className="mx-auto mt-8 flex h-44 w-44 items-center justify-center rounded-full border-[16px] border-blue-500/80 border-b-green-500/80 border-r-purple-500/80 bg-gradient-to-br from-blue-500/[0.06] to-purple-500/[0.06] shadow-[0_0_35px_rgba(59,130,246,0.10)] transition-transform duration-300 hover:scale-105">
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
            <div className="group relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#172131] via-[#131B29] to-[#101620] p-5 shadow-xl shadow-black/10 transition-all duration-300 hover:border-blue-500/20 sm:p-6 xl:col-span-2">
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
        ? "bg-blue-500/15 text-blue-300 border border-blue-500/30 shadow-sm shadow-blue-500/10"
        : "border border-white/[0.07] bg-white/[0.025] text-gray-400 hover:border-blue-500/20 hover:bg-blue-500/[0.06] hover:text-white"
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
        ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-sm shadow-cyan-500/10"
        : "border border-white/[0.07] bg-white/[0.025] text-gray-400 hover:border-cyan-500/20 hover:bg-cyan-500/[0.05] hover:text-white"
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

  <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-4 py-10 text-center">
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
      className="mt-4 rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-4 py-2.5 text-xs font-semibold text-cyan-300 transition-all hover:border-cyan-500/40 hover:bg-cyan-500/20"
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
    className="group flex w-full items-center gap-3 rounded-xl px-3 py-4 text-left transition-all duration-200 hover:bg-blue-500/[0.05] focus:outline-none focus:ring-1 focus:ring-blue-500/50"
  >
      <div
  className={`shrink-0 rounded-xl p-3 transition-transform duration-200 group-hover:scale-105 ${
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
            <div className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#172131] via-[#131B29] to-[#101620] p-5 shadow-xl shadow-black/10 transition-all duration-300 hover:border-blue-500/20 sm:p-6">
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
      className="group flex items-center justify-between gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-3 transition-all duration-200 hover:border-blue-500/20 hover:bg-blue-500/[0.04]"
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
        className={`shrink-0 whitespace-nowrap rounded-lg bg-white/[0.04] px-2.5 py-1.5 text-xs font-semibold ${renewal.color}`}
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

          {/* AI Business Insights */}
{(gymProfile.role === "owner" || gymProfile.role === "admin") && (
  <div className="group relative mt-8 overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#172747] via-[#111B2C] to-[#0B111D] p-5 shadow-xl shadow-blue-950/20 transition-all duration-300 hover:border-blue-400/30 sm:p-7">
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="rounded-2xl border border-blue-400/20 bg-gradient-to-br from-blue-500/20 to-cyan-500/10 p-3.5 text-blue-300 shadow-lg shadow-blue-500/10">
            <Zap size={25} />
          </div>

          <div>
            <h3 className="text-lg font-semibold text-white">
              GymOS AI Business Insights
            </h3>

            <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-400">
              Analyze your gym's performance, revenue, memberships,
              upcoming renewals, and collection risks with AI-powered insights.
            </p>
          </div>
        </div>

        <button
          onClick={generateBusinessInsights}
          disabled={aiInsightsLoading}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-blue-400/20 bg-gradient-to-r from-blue-600 to-blue-500 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/30 transition-all duration-300 hover:-translate-y-0.5 hover:from-blue-500 hover:to-cyan-500 hover:shadow-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {aiInsightsLoading ? (
            <>
              <RefreshCw size={16} className="animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Zap size={16} />
              {aiInsights ? "Regenerate Insights" : "Generate Insights"}
            </>
          )}
        </button>
      </div>

      {aiInsightsError && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {aiInsightsError}
        </div>
      )}

      {aiInsights && (
        <div className="rounded-2xl border border-blue-400/10 bg-[#080F1C]/70 p-4 shadow-inner shadow-black/20 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold text-white">
              Your Gym's Business Analysis
            </h4>

            <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
              Powered by {aiInsightsProvider}
            </span>
          </div>

          <div className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-300 sm:text-[15px]">
            {aiInsights}
          </div>

          <p className="mt-5 border-t border-white/10 pt-4 text-xs text-gray-500">
            AI-generated recommendations are for decision support.
            Review important business decisions before acting on them.
          </p>
        </div>
      )}

      {!aiInsights && !aiInsightsLoading && !aiInsightsError && (
        <div className="rounded-2xl border border-dashed border-blue-400/20 bg-blue-500/[0.03] p-6 text-center">
          <p className="text-sm text-gray-400">
            Generate your first AI business analysis to discover
            opportunities and risks in your gym.
          </p>
        </div>
      )}
    </div>
  </div>
)}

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
            className="group relative overflow-hidden rounded-3xl border border-yellow-500/15 bg-gradient-to-br from-[#292313] via-[#191A20] to-[#111722] p-5 text-left shadow-xl shadow-black/10 transition-all duration-300 hover:-translate-y-1 hover:border-yellow-400/40 hover:shadow-yellow-900/10 focus:outline-none focus:ring-2 focus:ring-yellow-400 sm:p-6"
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

              <div className="rounded-2xl border border-yellow-400/15 bg-yellow-500/10 p-3.5 shadow-lg shadow-yellow-900/10 transition-transform duration-300 group-hover:scale-110">
                <Wallet className="h-6 w-6 text-yellow-400" />
              </div>
            </div>

            <div className="mt-5 border-t border-white/[0.07] pt-4">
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
            className="group relative overflow-hidden rounded-3xl border border-red-500/15 bg-gradient-to-br from-[#29191D] via-[#1B1820] to-[#111722] p-5 text-left shadow-xl shadow-black/10 transition-all duration-300 hover:-translate-y-1 hover:border-red-400/40 hover:shadow-red-900/10 focus:outline-none focus:ring-2 focus:ring-red-400 sm:p-6"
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

              <div className="rounded-2xl border border-red-400/15 bg-red-500/10 p-3.5 shadow-lg shadow-red-900/10 transition-transform duration-300 group-hover:scale-110">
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
        </div>
      </div>

      {/* Global Search Command Palette */}
{searchOpen && (
  <div
    className="fixed inset-0 z-[100] flex items-start justify-center bg-black/75 px-4 pt-[15vh] backdrop-blur-sm"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        setSearchOpen(false);
      }
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dashboard search"
      className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#101722] shadow-2xl shadow-black/60"
    >
      <div className="flex items-center gap-3 border-b border-white/[0.08] px-4">
        <Search size={19} className="shrink-0 text-blue-400" />

        <input
          ref={searchInputRef}
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Search members or GymOS pages..."
          aria-label="Search members or pages"
          className="h-14 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
        />

        {searchLoading && (
          <span className="text-xs text-blue-400">Searching...</span>
        )}

        <button
          type="button"
          onClick={() => setSearchOpen(false)}
          aria-label="Close search"
          className="rounded-lg p-2 text-gray-500 transition hover:bg-white/10 hover:text-white"
        >
          <X size={17} />
        </button>
      </div>

      <div className="max-h-[55vh] overflow-y-auto p-3">
        {/* Quick Navigation */}
        <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">
          Quick Navigation
        </p>

        {navigation
          .filter(
            (item) =>
              item.href &&
              item.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
          )
          .map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.href}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  router.push(item.href!);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-gray-300 transition hover:bg-blue-500/10 hover:text-white"
              >
                <Icon size={17} className="text-blue-400" />
                <span className="flex-1">{item.name}</span>
                <ArrowRight size={15} className="text-gray-600" />
              </button>
            );
          })}

        {/* Member Results */}
        <div className="mb-2 mt-5 border-t border-white/[0.07] pt-4">
          <p className="px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500">
            Members
          </p>
        </div>

        {searchQuery.trim().length < 2 ? (
          <p className="px-2 py-4 text-xs text-gray-500">
            Enter at least 2 characters to search members.
          </p>
        ) : searchLoading ? (
          <p className="px-2 py-4 text-xs text-gray-500">
            Searching members...
          </p>
        ) : searchResults.length === 0 ? (
          <p className="px-2 py-4 text-xs text-gray-500">
            No matching members found.
          </p>
        ) : (
          searchResults.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => {
                setSearchOpen(false);
                router.push(`/members/${member.id}/edit?id=${member.id}`);
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-blue-500/10"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-sm font-bold text-blue-400">
                {member.full_name.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {member.full_name}
                </p>
                <p className="truncate text-xs text-gray-500">
                  {member.email || member.phone || "Member"}
                </p>
              </div>

              <ArrowRight size={15} className="text-gray-600" />
            </button>
          ))
        )}
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-3 text-[10px] text-gray-500">
        <span>Search GymOS pages and members</span>
        <span>ESC to close</span>
      </div>
    </div>
  </div>
)}
    </main>
  );
}
