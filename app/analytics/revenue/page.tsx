"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAnalyticsEntitlements } from "@/lib/saas/use-analytics-entitlements";
import {
  ArrowLeft,
  IndianRupee,
  TrendingUp,
  Clock,
  CalendarDays,
  Loader2,
  AlertCircle,
  RefreshCw,
  CreditCard,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  getISTDateParts,
  getISTDateString,
  getISTMonthDateString,
} from "@/lib/date-utils";

type Payment = {
  id: string;
  amount: number;
  payment_method: string;
  payment_status: string;
  payment_date: string;
};

type Expense = {
  id: string;
  title: string;
  category: string;
  amount: number;
  expense_date: string;
  payment_method: string;
  is_recurring: boolean;
};

export default function RevenueAnalyticsPage() {
  const router = useRouter();
  const {
  analytics: analyticsAccess,
  loading: entitlementsLoading,
  error: entitlementsError,
} = useAnalyticsEntitlements();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [today, setToday] = useState<Date | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedStartDate, setAppliedStartDate] = useState("");
  const [appliedEndDate, setAppliedEndDate] = useState("");

  async function fetchPayments() {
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

      // Get authenticated user's gym

const { data: gymUser, error: gymError } =
  await supabase
    .from("gym_users")
    .select("gym_id")
    .eq("user_id", userData.user.id)
    .maybeSingle();

if (gymError || !gymUser) {
  throw new Error(
    "Your gym account could not be found."
  );
}

const gymId = gymUser.gym_id;

      const { data, error: paymentsError } = await supabase
        .from("payments")
        .select(
          "id, amount, payment_method, payment_status, payment_date"
        )
        .eq("gym_id", gymId)
        .order("payment_date", { ascending: false });

      if (paymentsError) {
        throw new Error(paymentsError.message);
      }

      setPayments((data ?? []) as Payment[]);
      const { data: expenseData, error: expenseError } = await supabase
  .from("expenses")
  .select(`
    id,
    title,
    category,
    amount,
    expense_date,
    payment_method,
    is_recurring
  `)
  .eq("gym_id", gymId)
  .order("expense_date", { ascending: false });

if (expenseError) {
  throw new Error(expenseError.message);
}

setExpenses((expenseData ?? []) as Expense[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load revenue data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
  const { year, month, day } = getISTDateParts();

  setToday(new Date(Date.UTC(year, month, day, -5, -30)));

  if (entitlementsLoading) return;

  if (entitlementsError) {
    setError(entitlementsError);
    setLoading(false);
    return;
  }

  fetchPayments();
}, [entitlementsLoading, entitlementsError]);

  const paidPayments = payments.filter(
    (payment) => payment.payment_status === "paid"
  );

  const pendingPayments = payments.filter(
    (payment) => payment.payment_status === "pending"
  );

  const refundedPayments = payments.filter(
  (payment) => payment.payment_status === "refunded"
  );

  const filteredPayments = payments.filter((payment) => {
  const paymentDate = getISTDateString(
    new Date(payment.payment_date)
  );

  return (
    (!appliedStartDate || paymentDate >= appliedStartDate) &&
    (!appliedEndDate || paymentDate <= appliedEndDate)
  );
});

const filteredExpenses = expenses.filter((expense) => {
  return (
    (!appliedStartDate || expense.expense_date >= appliedStartDate) &&
    (!appliedEndDate || expense.expense_date <= appliedEndDate)
  );
});

const filteredPaidPayments = filteredPayments.filter(
  (payment) => payment.payment_status === "paid"
);

const filteredPendingPayments = filteredPayments.filter(
  (payment) => payment.payment_status === "pending"
);

const filteredRefundedPayments = filteredPayments.filter(
  (payment) => payment.payment_status === "refunded"
);

const filteredRevenue = filteredPaidPayments.reduce(
  (sum, payment) => sum + Number(payment.amount),
  0
);

const filteredExpenseTotal = filteredExpenses.reduce(
  (sum, expense) => sum + Number(expense.amount),
  0
);

const filteredNetProfit = filteredRevenue - filteredExpenseTotal;

const filteredProfitMargin =
  filteredRevenue > 0
    ? (filteredNetProfit / filteredRevenue) * 100
    : 0;

  const totalRevenue = filteredRevenue;

const pendingRevenue = filteredPendingPayments.reduce(
  (sum, payment) => sum + Number(payment.amount),
  0
);

const totalRefunded = filteredRefundedPayments.reduce(
  (sum, payment) => sum + Number(payment.amount),
  0
);

const totalExpenses = filteredExpenseTotal;

const netProfit = filteredNetProfit;

const profitMargin = filteredProfitMargin;

  const todayISTParts = today
  ? getISTDateParts(today)
  : null;

const previousMonthDate = todayISTParts
  ? new Date(
      Date.UTC(
        todayISTParts.year,
        todayISTParts.month - 1,
        1
      )
    )
  : null;

const previousMonthYear = previousMonthDate
  ? previousMonthDate.getUTCFullYear()
  : null;

const previousMonthIndex = previousMonthDate
  ? previousMonthDate.getUTCMonth()
  : null;

const todayRevenue = todayISTParts
  ? paidPayments
      .filter((payment) => {
        const paymentDate = getISTDateParts(
          new Date(payment.payment_date)
        );

        return (
          paymentDate.year === todayISTParts.year &&
          paymentDate.month === todayISTParts.month &&
          paymentDate.day === todayISTParts.day
        );
      })
      .reduce((sum, payment) => sum + Number(payment.amount), 0)
  : 0;

const monthRevenue = todayISTParts
  ? paidPayments
      .filter((payment) => {
        const paymentDate = getISTDateParts(
          new Date(payment.payment_date)
        );

        return (
          paymentDate.year === todayISTParts.year &&
          paymentDate.month === todayISTParts.month
        );
      })
      .reduce((sum, payment) => sum + Number(payment.amount), 0)
  : 0;

const monthExpenses = todayISTParts
  ? expenses
      .filter((expense) => {
        const [expenseYear, expenseMonth] = expense.expense_date
          .split("-")
          .map(Number);

        return (
          expenseYear === todayISTParts.year &&
          expenseMonth - 1 === todayISTParts.month
        );
      })
      .reduce((sum, expense) => sum + Number(expense.amount), 0)
  : 0;

const monthProfit = monthRevenue - monthExpenses;

const previousMonthRevenue =
  previousMonthYear !== null && previousMonthIndex !== null
    ? paidPayments
        .filter((payment) => {
          const paymentDate = getISTDateParts(
            new Date(payment.payment_date)
          );

          return (
            paymentDate.year === previousMonthYear &&
            paymentDate.month === previousMonthIndex
          );
        })
        .reduce((sum, payment) => sum + Number(payment.amount), 0)
    : 0;

const previousMonthExpenses =
  previousMonthYear !== null && previousMonthIndex !== null
    ? expenses
        .filter((expense) => {
          const [expenseYear, expenseMonth] = expense.expense_date
            .split("-")
            .map(Number);

          return (
            expenseYear === previousMonthYear &&
            expenseMonth - 1 === previousMonthIndex
          );
        })
        .reduce((sum, expense) => sum + Number(expense.amount), 0)
    : 0;

const revenueChange = monthRevenue - previousMonthRevenue;

const revenueGrowth =
  previousMonthRevenue > 0
    ? (revenueChange / previousMonthRevenue) * 100
    : 0;

const expenseChange = monthExpenses - previousMonthExpenses;

const expenseGrowth =
  previousMonthExpenses > 0
    ? (expenseChange / previousMonthExpenses) * 100
    : 0;

    // Financial Insights

const hasFinancialActivity =
  monthRevenue > 0 || monthExpenses > 0;

const revenueInsight =
  previousMonthRevenue === 0
    ? "Not enough previous-month data to identify a trend."
    : revenueChange > 0
      ? "Revenue is growing compared with the previous month."
      : revenueChange < 0
        ? "Revenue has declined compared with the previous month."
        : "Revenue is unchanged compared with the previous month.";

const expenseInsight =
  previousMonthExpenses === 0
    ? "Not enough previous-month data to compare expenses."
    : expenseChange < 0
      ? "Expenses have decreased. Good expense control."
      : expenseChange > 0
        ? "Expenses have increased. Review your spending."
        : "Expenses are unchanged compared with the previous month.";

const profitabilityInsight =
  !hasFinancialActivity
    ? "Financial activity will appear here once transactions are recorded."
    : monthProfit > 0
      ? "Your gym is currently operating at a positive net profit."
      : monthProfit < 0
        ? "Your expenses exceed revenue. Review your operating costs."
        : "Your revenue and expenses are currently balanced.";

const financialRecommendation =
  !hasFinancialActivity
    ? "Start recording membership payments and expenses to generate financial recommendations."
    : revenueChange < 0 && expenseChange > 0
      ? "Focus on member renewals and new memberships while reviewing unnecessary expenses."
      : revenueChange < 0
        ? "Focus on improving membership renewals and attracting new members."
        : expenseChange > 0
          ? "Review recurring expenses and identify opportunities to reduce costs."
          : monthProfit > 0
            ? "Maintain your current financial performance and monitor monthly profitability."
            : "Review your pricing, membership retention and operating expenses.";

  const monthlyData = useMemo(() => {
  if (!today) return [];

  const currentISTParts = getISTDateParts(today);

  return Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(
      Date.UTC(
        currentISTParts.year,
        currentISTParts.month - (5 - index),
        1
      )
    );

    const reportYear = monthDate.getUTCFullYear();
    const reportMonth = monthDate.getUTCMonth();

    const revenue = paidPayments
      .filter((payment) => {
        const paymentDate = getISTDateParts(
          new Date(payment.payment_date)
        );

        return (
          paymentDate.year === reportYear &&
          paymentDate.month === reportMonth
        );
      })
      .reduce(
        (sum, payment) => sum + Number(payment.amount),
        0
      );

    const expensesForMonth = expenses
      .filter((expense) => {
        const [expenseYear, expenseMonth] = expense.expense_date
          .split("-")
          .map(Number);

        return (
          expenseYear === reportYear &&
          expenseMonth - 1 === reportMonth
        );
      })
      .reduce(
        (sum, expense) => sum + Number(expense.amount),
        0
      );

    return {
      label: monthDate.toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      }),
      revenue,
      expenses: expensesForMonth,
      profit: revenue - expensesForMonth,
    };
  });
}, [paidPayments, expenses, today]);

// Revenue Forecast — based on the last 3 completed months

const completedRevenueMonths = monthlyData.slice(-4, -1);

const averageMonthlyRevenue =
  completedRevenueMonths.length > 0
    ? completedRevenueMonths.reduce(
        (sum, month) => sum + month.revenue,
        0
      ) / completedRevenueMonths.length
    : 0;

const projectedNextMonthRevenue = averageMonthlyRevenue;

const firstCompletedRevenue =
  completedRevenueMonths[0]?.revenue ?? 0;

const lastCompletedRevenue =
  completedRevenueMonths[completedRevenueMonths.length - 1]?.revenue ?? 0;

const forecastTrend =
  completedRevenueMonths.length < 3
    ? "Insufficient data"
    : lastCompletedRevenue > firstCompletedRevenue
      ? "Increasing"
      : lastCompletedRevenue < firstCompletedRevenue
        ? "Decreasing"
        : "Stable";

const forecastTrendColor =
  forecastTrend === "Increasing"
    ? "text-green-400"
    : forecastTrend === "Decreasing"
      ? "text-red-400"
      : "text-blue-400";

const monthlyReport = useMemo(() => {
  if (!today) return [];

  const currentISTParts = getISTDateParts(today);

  return Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(
      Date.UTC(
        currentISTParts.year,
        currentISTParts.month - (5 - index),
        1
      )
    );

    const reportYear = monthDate.getUTCFullYear();
    const reportMonth = monthDate.getUTCMonth();

    const monthPayments = payments.filter((payment) => {
      const paymentDate = getISTDateParts(
        new Date(payment.payment_date)
      );

      return (
        paymentDate.year === reportYear &&
        paymentDate.month === reportMonth
      );
    });

    const paid = monthPayments.filter(
      (payment) => payment.payment_status === "paid"
    );

    const pending = monthPayments.filter(
      (payment) => payment.payment_status === "pending"
    );

    const refunded = monthPayments.filter(
      (payment) => payment.payment_status === "refunded"
    );

    const collected = paid.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0
    );

    const pendingAmount = pending.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0
    );

    const refundedAmount = refunded.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0
    );

    const monthlyExpenses = expenses
      .filter((expense) => {
        const [expenseYear, expenseMonth] = expense.expense_date
          .split("-")
          .map(Number);

        return (
          expenseYear === reportYear &&
          expenseMonth - 1 === reportMonth
        );
      })
      .reduce(
        (sum, expense) => sum + Number(expense.amount),
        0
      );

    const monthlyProfit = collected - monthlyExpenses;

    const monthlyProfitMargin =
      collected > 0
        ? (monthlyProfit / collected) * 100
        : 0;

    return {
      label: monthDate.toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }),
      collected,
      paidCount: paid.length,
      pendingAmount,
      refundedAmount,
      monthlyExpenses,
      monthlyProfit,
      monthlyProfitMargin,
      average: paid.length > 0 ? collected / paid.length : 0,
    };
  });
}, [payments, expenses, today]);

  const maxMonthlyRevenue = Math.max(
  ...monthlyData.flatMap((item) => [
    item.revenue,
    item.expenses,
  ]),
  1
);

  const paymentMethods = [
    { name: "Cash", value: "cash" },
    { name: "UPI", value: "upi" },
    { name: "Card", value: "card" },
    { name: "Bank Transfer", value: "bank_transfer" },
    { name: "Other", value: "other" },
  ].map((method) => {
    const amount = filteredPaidPayments
      .filter((payment) => payment.payment_method === method.value)
      .reduce((sum, payment) => sum + Number(payment.amount), 0);

    return {
      ...method,
      amount,
    };
  });

const expenseCategoryData = Object.values(
  filteredExpenses.reduce((groups, expense) => {
    const category = expense.category;

    if (!groups[category]) {
      groups[category] = {
        name: category,
        amount: 0,
      };
    }

    groups[category].amount += Number(expense.amount);

    return groups;
  }, {} as Record<string, { name: string; amount: number }>)
).sort((a, b) => b.amount - a.amount);

const maxCategoryExpense = Math.max(
  ...expenseCategoryData.map((item) => item.amount),
  1
);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

    function downloadMonthlyReport() {
  const headers = [
  "Month",
  "Collected Revenue",
  "Total Expenses",
  "Net Profit",
  "Profit Margin (%)",
  "Successful Payments",
  "Pending Amount",
  "Refunded Amount",
  "Average Transaction",
];

  const rows = monthlyReport.map((item) => [
  item.label,
  item.collected,
  item.monthlyExpenses,
  item.monthlyProfit,
  item.monthlyProfitMargin.toFixed(2),
  item.paidCount,
  item.pendingAmount,
  item.refundedAmount,
  item.average.toFixed(2),
]);

  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\n");

  const blob = new Blob(
    ["\uFEFF" + csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "GymOS-Monthly-Collection-Report.csv";
  link.click();

  URL.revokeObjectURL(url);
}

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              onClick={() => router.push("/dashboard")}
              className="mb-4 flex items-center gap-2 text-sm text-gray-400 hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>

            <h1 className="text-2xl font-bold md:text-3xl">
              Revenue Analytics
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Understand your gym's financial performance.
            </p>
          </div>

          <button
            onClick={fetchPayments}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-24 text-gray-400">
            <Loader2 size={24} className="animate-spin" />
            Loading revenue analytics...
          </div>
        ) : !error ? (
          <>
            {/* Revenue Cards */}
            <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

              <div className="rounded-2xl border border-green-500/20 bg-green-500/5 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">Total Revenue</p>
                  <IndianRupee className="text-green-400" size={22} />
                </div>
                <h2 className="mt-4 text-2xl font-bold text-green-400">
                  {formatCurrency(totalRevenue)}
                </h2>
                <p className="mt-2 text-xs text-gray-500">
                  Successful payments in selected range
                </p>
              </div>

              <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">This Month</p>
                  <CalendarDays className="text-blue-400" size={22} />
                </div>
                <h2 className="mt-4 text-2xl font-bold text-blue-400">
                  {formatCurrency(monthRevenue)}
                </h2>
                <p className="mt-2 text-xs text-gray-500">
                  Current calendar month
                </p>
              </div>

              <div className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">Today's Revenue</p>
                  <TrendingUp className="text-purple-400" size={22} />
                </div>
                <h2 className="mt-4 text-2xl font-bold text-purple-400">
                  {formatCurrency(todayRevenue)}
                </h2>
                <p className="mt-2 text-xs text-gray-500">
                  Successful payments today
                </p>
              </div>

              <div className="rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">Pending Revenue</p>
                  <Clock className="text-yellow-400" size={22} />
                </div>
                <h2 className="mt-4 text-2xl font-bold text-yellow-400">
                  {formatCurrency(pendingRevenue)}
                </h2>
                <p className="mt-2 text-xs text-gray-500">
                  Recorded pending transactions
                </p>
              </div>
              <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
  <div className="flex items-center justify-between">
    <p className="text-sm text-gray-400">Refunded Amount</p>
    <RefreshCw className="text-red-400" size={22} />
  </div>

  <h2 className="mt-4 text-2xl font-bold text-red-400">
    {formatCurrency(totalRefunded)}
  </h2>

  <p className="mt-2 text-xs text-gray-500">
    {refundedPayments.length} refunded transactions
  </p>
</div>
            </div>

{/* Date Range Filters */}
<div className="mb-8 rounded-2xl border border-white/10 bg-[#111722] p-6">
  <div className="mb-5">
    <h2 className="text-lg font-semibold text-white">
      Filter Financial Analytics
    </h2>
    <p className="mt-1 text-sm text-gray-500">
      Select a custom date range to analyze your gym's financial performance.
    </p>
  </div>

  <div className="flex flex-wrap items-end gap-4">
    <div className="min-w-[200px] flex-1">
      <label className="mb-2 block text-sm text-gray-400">
        Start Date
      </label>
      <input
        type="date"
        value={startDate}
        max={endDate || undefined}
        onChange={(e) => setStartDate(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-[#080b12] px-4 py-3 text-white outline-none focus:border-blue-500"
      />
    </div>

    <div className="min-w-[200px] flex-1">
      <label className="mb-2 block text-sm text-gray-400">
        End Date
      </label>
      <input
        type="date"
        value={endDate}
        min={startDate || undefined}
        onChange={(e) => setEndDate(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-[#080b12] px-4 py-3 text-white outline-none focus:border-blue-500"
      />
    </div>

    <button
      onClick={() => {
        if (startDate && endDate && endDate < startDate) {
          setError("End date cannot be earlier than start date.");
          return;
        }

        setError("");
        setAppliedStartDate(startDate);
        setAppliedEndDate(endDate);
      }}
      className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500"
    >
      Apply Filter
    </button>

    <button
      onClick={() => {
        setStartDate("");
        setEndDate("");
        setAppliedStartDate("");
        setAppliedEndDate("");
        setError("");
      }}
      className="rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-gray-300 hover:bg-white/10"
    >
      Reset
    </button>
  </div>

  {(appliedStartDate || appliedEndDate) && (
    <p className="mt-4 text-xs text-blue-400">
      Active filter: {appliedStartDate || "Beginning"} — {appliedEndDate || "Today"}
    </p>
  )}
</div>

          {/* Financial Overview */}
<div className="mb-8">
  <div className="mb-5">
    <h2 className="text-lg font-semibold">Financial Overview</h2>
    <p className="mt-1 text-sm text-gray-500">
      Your gym's income, expenses and profitability.
    </p>
  </div>

  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

    {/* Total Expenses */}
    <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-5">
      <p className="text-sm text-gray-400">Total Expenses</p>
      <h3 className="mt-4 text-2xl font-bold text-orange-400">
        {formatCurrency(totalExpenses)}
      </h3>
      <p className="mt-2 text-xs text-gray-500">
        Expenses in selected range
      </p>
    </div>

    {/* Net Profit */}
    <div className={`rounded-2xl border p-5 ${
      netProfit >= 0
        ? "border-green-500/20 bg-green-500/5"
        : "border-red-500/20 bg-red-500/5"
    }`}>
      <p className="text-sm text-gray-400">Net Profit</p>
      <h3 className={`mt-4 text-2xl font-bold ${
        netProfit >= 0 ? "text-green-400" : "text-red-400"
      }`}>
        {formatCurrency(netProfit)}
      </h3>
      <p className="mt-2 text-xs text-gray-500">
        Revenue minus expenses
      </p>
    </div>

    {/* Profit Margin */}
    <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">
      <p className="text-sm text-gray-400">Profit Margin</p>
      <h3 className="mt-4 text-2xl font-bold text-blue-400">
        {profitMargin.toFixed(2)}%
      </h3>
      <p className="mt-2 text-xs text-gray-500">
        Net profit as a percentage of revenue
      </p>
    </div>

    {/* Monthly Profit */}
    <div className={`rounded-2xl border p-5 ${
      monthProfit >= 0
        ? "border-purple-500/20 bg-purple-500/5"
        : "border-red-500/20 bg-red-500/5"
    }`}>
      <p className="text-sm text-gray-400">This Month's Profit</p>
      <h3 className={`mt-4 text-2xl font-bold ${
        monthProfit >= 0 ? "text-purple-400" : "text-red-400"
      }`}>
        {formatCurrency(monthProfit)}
      </h3>
      <p className="mt-2 text-xs text-gray-500">
        Monthly revenue minus expenses
      </p>
    </div>

  </div>
</div>

{analyticsAccess.advanced && (
  <>
{/* Month-over-Month Comparison */}
<div className="mb-8">
  <div className="mb-5">
    <h2 className="text-lg font-semibold">
      Month-over-Month Performance
    </h2>
    <p className="mt-1 text-sm text-gray-500">
      Compare this month's financial performance with the previous month.
    </p>
  </div>

  <div className="grid gap-4 sm:grid-cols-3">

    <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
      <p className="text-sm text-gray-400">Revenue Change</p>

      <h3 className={`mt-3 text-2xl font-bold ${
        revenueChange >= 0 ? "text-green-400" : "text-red-400"
      }`}>
        {revenueChange >= 0 ? "+" : "-"}
        {formatCurrency(Math.abs(revenueChange))}
      </h3>

      <p className={`mt-2 text-sm ${
        revenueChange >= 0 ? "text-green-400" : "text-red-400"
      }`}>
        {previousMonthRevenue > 0
          ? `${revenueChange >= 0 ? "+" : ""}${revenueGrowth.toFixed(2)}% vs previous month`
          : "No previous-month revenue"}
      </p>
    </div>

    <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
      <p className="text-sm text-gray-400">Expense Change</p>

      <h3 className={`mt-3 text-2xl font-bold ${
        expenseChange <= 0 ? "text-green-400" : "text-red-400"
      }`}>
        {expenseChange >= 0 ? "+" : "-"}
        {formatCurrency(Math.abs(expenseChange))}
      </h3>

      <p className={`mt-2 text-sm ${
        expenseChange <= 0 ? "text-green-400" : "text-red-400"
      }`}>
        {previousMonthExpenses > 0
          ? `${expenseChange >= 0 ? "+" : ""}${expenseGrowth.toFixed(2)}% vs previous month`
          : "No previous-month expenses"}
      </p>
    </div>

    <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
      <p className="text-sm text-gray-400">Previous Month Revenue</p>

      <h3 className="mt-3 text-2xl font-bold text-blue-400">
        {formatCurrency(previousMonthRevenue)}
      </h3>

      <p className="mt-2 text-xs text-gray-500">
        Previous calendar month collections
      </p>
    </div>

  </div>
</div>
</>
)}

{analyticsAccess.advanced && (
  <>
{/* Smart Financial Insights */}
<div className="mb-8">

  <div className="mb-5">
    <h2 className="text-lg font-semibold">
      Smart Financial Insights
    </h2>

    <p className="mt-1 text-sm text-gray-500">
      Automated observations and recommendations based on your gym's financial performance.
    </p>
  </div>

  <div className="grid gap-4 sm:grid-cols-2">

    {/* Revenue Insight */}
    <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
      <p className="text-sm font-semibold text-green-400">
        Revenue Trend
      </p>

      <p className="mt-3 text-sm leading-6 text-gray-300">
        {revenueInsight}
      </p>
    </div>

    {/* Expense Insight */}
    <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
      <p className="text-sm font-semibold text-orange-400">
        Expense Control
      </p>

      <p className="mt-3 text-sm leading-6 text-gray-300">
        {expenseInsight}
      </p>
    </div>

    {/* Profitability Insight */}
    <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
      <p className="text-sm font-semibold text-purple-400">
        Profitability
      </p>

      <p className="mt-3 text-sm leading-6 text-gray-300">
        {profitabilityInsight}
      </p>

      <p className="mt-3 text-lg font-bold text-white">
        {formatCurrency(monthProfit)}
      </p>

      <p className="text-xs text-gray-500">
        Current month net profit
      </p>
    </div>

    {/* Recommendation */}
    <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">
      <p className="text-sm font-semibold text-blue-400">
        Financial Recommendation
      </p>

      <p className="mt-3 text-sm leading-6 text-gray-300">
        {financialRecommendation}
      </p>
    </div>

  </div>
</div>
 </>
)}

{analyticsAccess.advanced && (
  <>
{/* Revenue Forecast */}
<div className="mb-8 rounded-2xl border border-blue-500/20 bg-[#111722] p-6">

  <div className="mb-6">
    <h2 className="text-lg font-semibold">
      Revenue Forecast
    </h2>

    <p className="mt-1 text-sm text-gray-500">
      Estimated revenue based on the last three completed calendar months.
    </p>
  </div>

  <div className="grid gap-5 sm:grid-cols-3">

    <div>
      <p className="text-sm text-gray-400">
        Projected Next Month Revenue
      </p>

      <h3 className="mt-3 text-2xl font-bold text-blue-400">
        {formatCurrency(projectedNextMonthRevenue)}
      </h3>
    </div>

    <div>
      <p className="text-sm text-gray-400">
        Average Monthly Revenue
      </p>

      <h3 className="mt-3 text-2xl font-bold text-white">
        {formatCurrency(averageMonthlyRevenue)}
      </h3>
    </div>

    <div>
      <p className="text-sm text-gray-400">
        Revenue Trend
      </p>

      <h3 className={`mt-3 text-2xl font-bold ${forecastTrendColor}`}>
        {forecastTrend}
      </h3>
    </div>

  </div>

  <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
    <p className="text-xs leading-6 text-gray-400">
      This forecast uses the average revenue of the last three completed
      calendar months. It is an estimate, not a guarantee of future income.
      Actual results may vary.
    </p>
  </div>
</div>
</>
)}

            {/* Monthly Revenue Chart */}
            <div className="mb-8 rounded-2xl border border-white/10 bg-[#111722] p-6">
              <div className="mb-8">
                <h2 className="text-lg font-semibold">
                  Monthly Revenue vs Expenses
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Successful payment collections over the last six months.
                </p>
              </div>

              <div className="flex h-64 items-end gap-3 sm:gap-6">
                {monthlyData.map((item) => (
                  <div
                    key={item.label}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-3"
                  >
                    <div className="flex flex-col items-center gap-1 text-[9px] sm:text-xs">
  <span className="text-green-400">
    {formatCurrency(item.revenue)}
  </span>
  <span className="text-orange-400">
    {formatCurrency(item.expenses)}
  </span>
</div>
                    <div className="flex h-full w-full items-end justify-center gap-1">
  {/* Revenue Bar */}
  <div
    className="w-1/2 rounded-t-md bg-green-500 transition-all duration-500"
    title={`Revenue: ${formatCurrency(item.revenue)}`}
    style={{
      height: `${
        item.revenue > 0
          ? Math.max(
              (item.revenue / maxMonthlyRevenue) * 100,
              2
            )
          : 0
      }%`,
    }}
  />

  {/* Expense Bar */}
  <div
    className="w-1/2 rounded-t-md bg-orange-500 transition-all duration-500"
    title={`Expenses: ${formatCurrency(item.expenses)}`}
    style={{
      height: `${
        item.expenses > 0
          ? Math.max(
              (item.expenses / maxMonthlyRevenue) * 100,
              2
            )
          : 0
      }%`,
    }}
  />
</div>
<div className="mt-4 flex flex-wrap gap-5 text-xs">
  <span className="flex items-center gap-2 text-gray-400">
    <span className="h-2.5 w-2.5 rounded-sm bg-green-500" />
    Revenue
  </span>

  <span className="flex items-center gap-2 text-gray-400">
    <span className="h-2.5 w-2.5 rounded-sm bg-orange-500" />
    Expenses
  </span>
</div>

                    <span className="text-xs text-gray-400">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

{analyticsAccess.advanced && (
  <>
{/* Expense Category Breakdown */}
<div className="mb-8 rounded-2xl border border-white/10 bg-[#111722] p-6">
  <div className="mb-6">
    <h2 className="text-lg font-semibold">
      Expense Category Breakdown
    </h2>
    <p className="mt-1 text-sm text-gray-500">
      Understand where your gym's money is being spent.
    </p>
  </div>

  {expenseCategoryData.length === 0 ? (
    <p className="py-8 text-center text-sm text-gray-500">
      No expense records available yet.
    </p>
  ) : (
    <div className="space-y-5">
      {expenseCategoryData.map((item) => (
        <div key={item.name}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-sm capitalize text-gray-300">
              {item.name.replaceAll("_", " ")}
            </span>

            <span className="text-sm font-semibold text-orange-400">
              {formatCurrency(item.amount)}
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-white/5">
            <div
              className="h-full rounded-full bg-orange-500 transition-all duration-500"
              style={{
                width: `${(item.amount / maxCategoryExpense) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )}
</div>
</>
)}

{analyticsAccess.advanced && (
  <>
          {/* Monthly Financial Report */}
<div className="mb-8 rounded-2xl border border-white/10 bg-[#111722] p-6">

  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
    <div>
      <h2 className="text-lg font-semibold">
        Monthly Financial Report
      </h2>

      <p className="mt-1 text-sm text-gray-500">
        Detailed financial summary for the last six months.
      </p>
    </div>

    <button
      onClick={downloadMonthlyReport}
      className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-500"
    >
      Download CSV
    </button>
  </div>

  <div className="overflow-x-auto">
    <table className="w-full min-w-[1250px] text-left text-sm">

      <thead>
  <tr className="border-b border-white/10 text-gray-400">
    <th className="px-4 py-3">Month</th>
    <th className="px-4 py-3">Revenue</th>
    <th className="px-4 py-3">Expenses</th>
    <th className="px-4 py-3">Net Profit</th>
    <th className="px-4 py-3">Profit Margin</th>
    <th className="px-4 py-3">Payments</th>
    <th className="px-4 py-3">Pending</th>
    <th className="px-4 py-3">Refunded</th>
    <th className="px-4 py-3">Average</th>
  </tr>
 </thead>

      <tbody>
  {monthlyReport.map((item) => (
    <tr
      key={item.label}
      className="border-b border-white/5 hover:bg-white/[0.02]"
    >
      <td className="px-4 py-4 font-medium text-white">
        {item.label}
      </td>

      <td className="px-4 py-4 font-semibold text-green-400">
        {formatCurrency(item.collected)}
      </td>

      <td className="px-4 py-4 text-orange-400">
        {formatCurrency(item.monthlyExpenses)}
      </td>

      <td
        className={`px-4 py-4 font-semibold ${
          item.monthlyProfit >= 0
            ? "text-green-400"
            : "text-red-400"
        }`}
      >
        {formatCurrency(item.monthlyProfit)}
      </td>

      <td
        className={`px-4 py-4 ${
          item.monthlyProfitMargin >= 0
            ? "text-green-400"
            : "text-red-400"
        }`}
      >
        {item.monthlyProfitMargin.toFixed(2)}%
      </td>

      <td className="px-4 py-4 text-gray-300">
        {item.paidCount}
      </td>

      <td className="px-4 py-4 text-yellow-400">
        {formatCurrency(item.pendingAmount)}
      </td>

      <td className="px-4 py-4 text-red-400">
        {formatCurrency(item.refundedAmount)}
      </td>

      <td className="px-4 py-4 text-blue-400">
        {formatCurrency(item.average)}
      </td>
    </tr>
  ))}
 </tbody>

    </table>
  </div>
 </div>
  </>
)}

{analyticsAccess.advanced && (
  <>
            {/* Payment Methods */}
            <div className="rounded-2xl border border-white/10 bg-[#111722] p-6">
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                  <Wallet size={22} />
                </div>

                <div>
                  <h2 className="font-semibold">
                    Revenue by Payment Method
                  </h2>
                  <p className="text-sm text-gray-500">
                    Breakdown of successful transactions.
                  </p>
                </div>
              </div>

              {totalRevenue === 0 ? (
  <p className="py-8 text-center text-sm text-gray-500">
    No successful payment records available for the selected date range.
  </p>
 ) : (
  <div className="space-y-5">
                {paymentMethods.map((method) => {
                  const percentage =
                    totalRevenue > 0
                      ? (method.amount / totalRevenue) * 100
                      : 0;

                  return (
                    <div key={method.value}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="text-sm text-gray-300">
                          {method.name}
                        </span>

                        <div className="text-right">
                          <span className="text-sm font-semibold">
                            {formatCurrency(method.amount)}
                          </span>
                          <span className="ml-2 text-xs text-gray-500">
                            {percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            </div>
             </>
)}

            {/* Note */}
            <p className="mt-6 text-xs leading-5 text-gray-500">
              Analytics are calculated from recorded payment entries.
              Pending and failed transactions are not counted as collected
              revenue. Refund adjustments and payment gateway fees are not
              included in these figures.
            </p>
          </>
        ) : null}

      </div>
    </main>
  );
}