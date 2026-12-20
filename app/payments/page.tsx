"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Search,
  Plus,
  ArrowLeft,
  Loader2,
  AlertCircle,
  IndianRupee,
  Clock,
  CheckCircle2,
  RefreshCw,
  FileText,
  Download,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Payment = {
  id: string;
  member_id: string;
  amount: number;
  payment_method: string;
  payment_status: string;
  transaction_reference: string | null;
  payment_date: string;
  notes: string | null;
  members: {
    full_name: string;
    phone: string | null;
  } | null;
};

export default function PaymentsPage() {
  const router = useRouter();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedPayment, setSelectedPayment] =
  useState<Payment | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  // Payment History Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
// Payment History Sorting
  const [sortField, setSortField] = useState<
  "date" | "member" | "amount" | "status"
>("date");

const [sortDirection, setSortDirection] = useState<
  "asc" | "desc"
>("desc");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentDate(new Date());
    fetchPayments();
  }, []);
  
  useEffect(() => {
  setCurrentPage(1);
}, [
  search,
  statusFilter,
  methodFilter,
  dateFilter,
  pageSize,
  sortField,
  sortDirection,
]);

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

      const { data: gymUser, error: gymError } = await supabase
  .from("gym_users")
  .select("gym_id, role")
  .eq("user_id", userData.user.id)
  .maybeSingle();

if (gymError || !gymUser) {
  throw new Error("Gym account not found.");
}

if (!["owner", "admin"].includes(gymUser.role)) {
  throw new Error(
    "You don't have permission to manage payments."
  );
}

      const { data, error: paymentsError } = await supabase
        .from("payments")
        .select(`
          id,
          member_id,
          amount,
          payment_method,
          payment_status,
          transaction_reference,
          payment_date,
          notes,
          members!payments_gym_member_fk (
          full_name,
          phone
          )
        `)
        .eq("gym_id", gymUser.gym_id)
        .order("payment_date", { ascending: false });

      if (paymentsError) {
        throw new Error(paymentsError.message);
      }

      setPayments((data || []) as unknown as Payment[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load payments."
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredPayments = payments.filter((payment) => {
  const searchTerm = search.toLowerCase();

  const matchesSearch =
    payment.members?.full_name
      ?.toLowerCase()
      .includes(searchTerm) ||
    payment.members?.phone?.includes(searchTerm) ||
    payment.transaction_reference
      ?.toLowerCase()
      .includes(searchTerm);

  const matchesStatus =
    statusFilter === "all" ||
    payment.payment_status === statusFilter;

  const matchesMethod =
    methodFilter === "all" ||
    payment.payment_method === methodFilter;

  let matchesDate = true;

  if (dateFilter !== "all" && currentDate) {
    const paymentDate = new Date(payment.payment_date);

    const startOfToday = new Date(currentDate);
    startOfToday.setHours(0, 0, 0, 0);

    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

    const startOfPaymentDay = new Date(paymentDate);
    startOfPaymentDay.setHours(0, 0, 0, 0);

    if (dateFilter === "today") {
      matchesDate =
        startOfPaymentDay.getTime() === startOfToday.getTime();
    }

    if (dateFilter === "7days") {
      const startDate = new Date(startOfToday);
      startDate.setDate(startDate.getDate() - 6);

      matchesDate =
        paymentDate >= startDate &&
        paymentDate < startOfTomorrow;
    }

    if (dateFilter === "30days") {
      const startDate = new Date(startOfToday);
      startDate.setDate(startDate.getDate() - 29);

      matchesDate =
        paymentDate >= startDate &&
        paymentDate < startOfTomorrow;
    }

    if (dateFilter === "thisMonth") {
      const startDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        1
      );

      matchesDate =
        paymentDate >= startDate &&
        paymentDate < startOfTomorrow;
    }

    if (dateFilter === "lastMonth") {
      const startDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - 1,
        1
      );

      const endDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        1
      );

      matchesDate =
        paymentDate >= startDate &&
        paymentDate < endDate;
    }
  }

  return (
    matchesSearch &&
    matchesStatus &&
    matchesMethod &&
    matchesDate
  );
});

// Filtered Payment Summary

const filteredCollected = filteredPayments
  .filter((payment) => payment.payment_status === "paid")
  .reduce((sum, payment) => sum + Number(payment.amount), 0);

const filteredPending = filteredPayments
  .filter((payment) => payment.payment_status === "pending")
  .reduce((sum, payment) => sum + Number(payment.amount), 0);

const filteredTransactionCount = filteredPayments.length;

// Sort Payment History

const sortedPayments = [...filteredPayments].sort((a, b) => {
  let comparison = 0;

  if (sortField === "member") {
    comparison = (a.members?.full_name || "Unknown Member")
      .localeCompare(b.members?.full_name || "Unknown Member");
  }

  if (sortField === "amount") {
    comparison = Number(a.amount) - Number(b.amount);
  }

  if (sortField === "date") {
    comparison =
      new Date(a.payment_date).getTime() -
      new Date(b.payment_date).getTime();
  }

  if (sortField === "status") {
    comparison = a.payment_status.localeCompare(b.payment_status);
  }

  return sortDirection === "asc" ? comparison : -comparison;
});

// Payment History Pagination

const totalPages = Math.max(
  1,
  Math.ceil(sortedPayments.length / pageSize)
);

const paginatedPayments = sortedPayments.slice(
  (currentPage - 1) * pageSize,
  currentPage * pageSize
);

const startItem =
  sortedPayments.length === 0
    ? 0
    : (currentPage - 1) * pageSize + 1;

const endItem = Math.min(
  currentPage * pageSize,
  sortedPayments.length
);

  const totalCollected = payments
    .filter((p) => p.payment_status === "paid")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const totalPending = payments
    .filter((p) => p.payment_status === "pending")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const totalRefunded = payments
    .filter((p) => p.payment_status === "refunded")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const paidCount = payments.filter(
    (p) => p.payment_status === "paid"
  ).length;

// Collection Dashboard Statistics

const today = currentDate;

const todayCollection = today
  ? payments
      .filter((payment) => {
        const paymentDate = new Date(payment.payment_date);

        return (
          payment.payment_status === "paid" &&
          paymentDate.toDateString() === today.toDateString()
        );
      })
      .reduce((sum, payment) => sum + Number(payment.amount), 0)
  : 0;

const monthlyCollection = today
  ? payments
      .filter((payment) => {
        const paymentDate = new Date(payment.payment_date);

        return (
          payment.payment_status === "paid" &&
          paymentDate.getMonth() === today.getMonth() &&
          paymentDate.getFullYear() === today.getFullYear()
        );
      })
      .reduce((sum, payment) => sum + Number(payment.amount), 0)
  : 0;

const totalTransactions = payments.length;

const averageTransaction =
  paidCount > 0 ? totalCollected / paidCount : 0;

  // Payment Method Analytics

const paymentMethodBreakdown = [
  { key: "cash", label: "Cash" },
  { key: "upi", label: "UPI" },
  { key: "card", label: "Card" },
  { key: "bank_transfer", label: "Bank Transfer" },
  { key: "other", label: "Other" },
].map((method) => {
  const methodPayments = payments.filter(
    (payment) =>
      payment.payment_status === "paid" &&
      payment.payment_method?.toLowerCase() === method.key
  );

  const amount = methodPayments.reduce(
    (sum, payment) => sum + Number(payment.amount),
    0
  );

  return {
    ...method,
    amount,
    count: methodPayments.length,
    percentage:
      totalCollected > 0
        ? (amount / totalCollected) * 100
        : 0,
  };
});

function exportPaymentsCsv() {
  if (filteredPayments.length === 0) {
    return;
  }

  const headers = [
    "Member Name",
    "Phone",
    "Amount",
    "Payment Method",
    "Payment Date",
    "Transaction Reference",
    "Payment Status",
  ];

  const escapeCsv = (value: unknown) => {
    let text = String(value ?? "");

    // Prevent spreadsheet formula injection.
    if (/^[=+\-@\t\r]/.test(text)) {
      text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
  };

  const rows = filteredPayments.map((payment) => [
    payment.members?.full_name || "Unknown Member",
    payment.members?.phone || "",
    Number(payment.amount).toFixed(2),
    payment.payment_method.replace("_", " "),
    new Date(payment.payment_date).toLocaleDateString("en-IN"),
    payment.transaction_reference || "",
    payment.payment_status,
  ]);

  const csvContent = [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\n");

  const blob = new Blob(
    ["\uFEFF" + csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `GymOS-Payments-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  }

  function getStatusStyle(status: string) {
    switch (status) {
      case "paid":
        return "bg-green-500/10 text-green-400";

      case "pending":
        return "bg-yellow-500/10 text-yellow-400";

      case "failed":
        return "bg-red-500/10 text-red-400";

      case "refunded":
        return "bg-purple-500/10 text-purple-400";

      default:
        return "bg-gray-500/10 text-gray-400";
    }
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

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                <CreditCard size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-bold md:text-3xl">
                  Payments
                </h1>

                <p className="text-sm text-gray-400">
                  Track and manage gym payments
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
  <button
    type="button"
    onClick={() => router.push("/payments/pending")}
    className="flex items-center gap-2 rounded-xl border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm font-medium text-yellow-400 transition hover:bg-yellow-500/20"
  >
    <AlertCircle size={17} />
    Outstanding Payments
  </button>

  <button
    type="button"
    onClick={() => router.push("/payments/new")}
    className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-500"
  >
    <Plus size={18} />
    Record Payment
  </button>
</div>

        </div>

        {/* Statistics */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Total Collected
              </p>
              <IndianRupee className="text-green-400" size={20} />
            </div>

            <h2 className="mt-3 text-2xl font-bold text-green-400">
              {formatCurrency(totalCollected)}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Pending Amount
              </p>
              <Clock className="text-yellow-400" size={20} />
            </div>

            <h2 className="mt-3 text-2xl font-bold text-yellow-400">
              {formatCurrency(totalPending)}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Paid Transactions
              </p>
              <CheckCircle2 className="text-blue-400" size={20} />
            </div>

            <h2 className="mt-3 text-2xl font-bold">
              {paidCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Total Refunded
              </p>
              <RefreshCw className="text-purple-400" size={20} />
            </div>

            <h2 className="mt-3 text-2xl font-bold text-purple-400">
              {formatCurrency(totalRefunded)}
            </h2>
          </div>
{/* Today's Collection */}
<div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
  <div className="flex items-center justify-between">
    <p className="text-sm text-gray-400">
      Today's Collection
    </p>
    <IndianRupee className="text-cyan-400" size={20} />
  </div>

  <h2 className="mt-3 text-2xl font-bold text-cyan-400">
    {formatCurrency(todayCollection)}
  </h2>
</div>

{/* This Month's Collection */}
<div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
  <div className="flex items-center justify-between">
    <p className="text-sm text-gray-400">
      This Month's Collection
    </p>
    <IndianRupee className="text-blue-400" size={20} />
  </div>

  <h2 className="mt-3 text-2xl font-bold text-blue-400">
    {formatCurrency(monthlyCollection)}
  </h2>
</div>

{/* Total Transactions */}
<div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
  <div className="flex items-center justify-between">
    <p className="text-sm text-gray-400">
      Total Transactions
    </p>
    <CreditCard className="text-purple-400" size={20} />
  </div>

  <h2 className="mt-3 text-2xl font-bold">
    {totalTransactions}
  </h2>
</div>

{/* Average Transaction */}
<div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
  <div className="flex items-center justify-between">
    <p className="text-sm text-gray-400">
      Average Transaction
    </p>
    <IndianRupee className="text-green-400" size={20} />
  </div>

  <h2 className="mt-3 text-2xl font-bold text-green-400">
    {formatCurrency(averageTransaction)}
  </h2>
</div>
        </div>

        {/* Payment Method Analytics */}
<div className="mb-7 rounded-2xl border border-white/10 bg-[#111722] p-5 md:p-6">

  <div className="mb-6">
    <h2 className="text-lg font-bold">
      Payment Method Analytics
    </h2>

    <p className="mt-1 text-sm text-gray-400">
      Revenue distribution across different payment methods
    </p>
  </div>

  <div className="space-y-6">

    {paymentMethodBreakdown.map((method) => (
      <div key={method.key}>

        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">

          <div>
            <p className="font-medium text-white">
              {method.label}
            </p>

            <p className="text-xs text-gray-500">
              {method.count} transactions
            </p>
          </div>

          <div className="text-right">
            <p className="font-semibold text-white">
              {formatCurrency(method.amount)}
            </p>

            <p className="text-xs text-blue-400">
              {method.percentage.toFixed(1)}%
            </p>
          </div>

        </div>

        <div className="h-2 overflow-hidden rounded-full bg-white/5">

          <div
            className="h-full rounded-full bg-blue-500 transition-all duration-500"
            style={{
              width: `${method.percentage}%`,
            }}
          />

        </div>

      </div>
    ))}

  </div>
</div>
        {/* Search */}
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-white/10 bg-[#111722] px-4 py-3">
          <Search size={19} className="text-gray-500" />

          <input
            type="text"
            placeholder="Search member, phone or transaction reference..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
          />
        </div>

        {/* Filters */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="all">All Payment Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="all">All Payment Methods</option>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="other">Other</option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="thisMonth">This Month</option>
            <option value="lastMonth">Last Month</option>
          </select>

        </div>
        {/* Payment Sorting Toolbar */}
<div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#111722] p-4">

  <div>
    <p className="text-sm font-semibold text-white">
      Sort Payment History
    </p>
    <p className="mt-1 text-xs text-gray-500">
      Organize transactions by your preferred order.
    </p>
  </div>

  <div className="flex flex-wrap items-center gap-3">

    <select
      value={sortField}
      onChange={(e) =>
        setSortField(
          e.target.value as "date" | "member" | "amount" | "status"
        )
      }
      className="rounded-lg border border-white/10 bg-[#080b12] px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
    >
      <option value="date">Payment Date</option>
      <option value="member">Member Name</option>
      <option value="amount">Payment Amount</option>
      <option value="status">Payment Status</option>
    </select>

    <select
      value={sortDirection}
      onChange={(e) =>
        setSortDirection(e.target.value as "asc" | "desc")
      }
      className="rounded-lg border border-white/10 bg-[#080b12] px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
    >
      <option value="desc">Descending</option>
      <option value="asc">Ascending</option>
    </select>

  </div>
</div>

        {/* Filtered Results and Reset */}
<div className="mb-5 flex flex-wrap items-center justify-between gap-4">

  <p className="text-sm text-gray-400">
    Showing{" "}
    <span className="font-semibold text-white">
      {filteredPayments.length}
    </span>{" "}
    of {payments.length} payments
  </p>

  <button
    type="button"
    onClick={() => {
      setSearch("");
      setStatusFilter("all");
      setMethodFilter("all");
      setDateFilter("all");
    }}
    className="rounded-lg border border-white/10 bg-[#111722] px-4 py-2 text-sm text-gray-300 transition hover:border-blue-500/40 hover:text-white"
  >
    Reset All Filters
  </button>

</div>

{/* Filtered Collection Summary */}
<div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">

  <div className="rounded-xl border border-white/10 bg-[#111722] p-4">
    <p className="text-sm text-gray-400">
      Filtered Collection
    </p>
    <h3 className="mt-2 text-xl font-bold text-green-400">
      {formatCurrency(filteredCollected)}
    </h3>
  </div>

  <div className="rounded-xl border border-white/10 bg-[#111722] p-4">
    <p className="text-sm text-gray-400">
      Filtered Pending Amount
    </p>
    <h3 className="mt-2 text-xl font-bold text-yellow-400">
      {formatCurrency(filteredPending)}
    </h3>
  </div>

  <div className="rounded-xl border border-white/10 bg-[#111722] p-4">
    <p className="text-sm text-gray-400">
      Filtered Transactions
    </p>
    <h3 className="mt-2 text-xl font-bold text-blue-400">
      {filteredTransactionCount}
    </h3>
  </div>

</div>

        {/* Payments Table */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4">

  <div>
    <h2 className="font-semibold">
      Payment History
    </h2>

    <p className="mt-1 text-xs text-gray-500">
      All recorded payment transactions
    </p>
  </div>

  <button
    type="button"
    onClick={exportPaymentsCsv}
    disabled={filteredPayments.length === 0}
    className="flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-sm font-medium text-blue-400 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-40"
  >
    <Download size={17} />
    Export CSV
  </button>

</div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-gray-400">
              <Loader2 className="animate-spin" size={22} />
              Loading payments...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center py-16 text-center">
              <AlertCircle size={30} className="mb-3 text-red-400" />

              <p className="font-medium text-red-400">
                Unable to load payments
              </p>

              <p className="mt-2 max-w-lg px-4 text-sm text-gray-500">
                {error}
              </p>

              <button
                onClick={fetchPayments}
                className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm"
              >
                Try Again
              </button>

            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="py-20 text-center">
              <CreditCard
                size={38}
                className="mx-auto mb-4 text-gray-600"
              />

              <h3 className="font-semibold">
                No payments found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Record your first payment to see it here.
              </p>

              <button
                onClick={() => router.push("/payments/new")}
                className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold"
              >
                Record Payment
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">

                <thead className="border-b border-white/10 bg-white/[0.02] text-gray-400">
                  <tr>
                    <th className="px-5 py-4">Member</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Method</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Reference</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedPayments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="border-b border-white/5 transition hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium">
                          {payment.members?.full_name || "Unknown Member"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {payment.members?.phone || "No phone"}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-semibold text-white">
                        {formatCurrency(Number(payment.amount))}
                      </td>

                      <td className="px-5 py-4 capitalize text-gray-300">
                        {payment.payment_method.replace("_", " ")}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {new Date(
                          payment.payment_date
                        ).toLocaleDateString("en-IN")}
                      </td>

                      <td className="px-5 py-4 text-gray-400">
                        {payment.transaction_reference || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${getStatusStyle(
                            payment.payment_status
                          )}`}
                        >
                          {payment.payment_status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
  <div className="flex flex-wrap items-center gap-2">
    <button
      type="button"
      onClick={() => setSelectedPayment(payment)}
      className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 py-2 text-xs font-semibold text-purple-400 transition hover:bg-purple-500/20"
    >
      View Details
    </button>

    <button
      type="button"
      onClick={() =>
        router.push(`/payments/${payment.id}/receipt`)
      }
      className="inline-flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-400 transition hover:bg-blue-500/20"
    >
      <FileText size={15} />
      View Receipt
    </button>
  </div>
</td>
                    </tr>
                  ))}
                </tbody>

              </table>
                        </div>
          )}

          {/* Payment History Pagination */}
          {filteredPayments.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-4">

              <div className="flex flex-wrap items-center gap-3">

                <p className="text-sm text-gray-400">
                  Showing{" "}
                  <span className="font-semibold text-white">
                    {startItem}-{endItem}
                  </span>{" "}
                  of {filteredPayments.length}
                </p>

                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="rounded-lg border border-white/10 bg-[#080b12] px-3 py-2 text-sm text-white outline-none"
                >
                  <option value={10}>10 per page</option>
                  <option value={25}>25 per page</option>
                  <option value={50}>50 per page</option>
                  <option value={100}>100 per page</option>
                </select>

              </div>

              <div className="flex items-center gap-3">

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={currentPage === 1}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="text-sm text-gray-400">
                  Page{" "}
                  <span className="font-semibold text-white">
                    {currentPage}
                  </span>{" "}
                  of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                  disabled={currentPage >= totalPages}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>

              </div>

            </div>
          )}

        </div>

      </div>
      {/* Payment Details Modal */}
{selectedPayment && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    onClick={() => setSelectedPayment(null)}
  >
    <div
      className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111722] p-6 shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">
            Payment Details
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Complete transaction information
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSelectedPayment(null)}
          className="rounded-lg border border-white/10 px-3 py-2 text-gray-400 hover:bg-white/5 hover:text-white"
        >
          ✕
        </button>
      </div>

      <div className="space-y-4">

        <div className="rounded-xl border border-white/10 bg-[#080b12] p-4">
          <p className="text-xs text-gray-500">
            Payment Amount
          </p>
          <p className="mt-1 text-3xl font-bold text-white">
            {formatCurrency(Number(selectedPayment.amount))}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">

          <div>
            <p className="text-xs text-gray-500">Member</p>
            <p className="mt-1 font-medium text-white">
              {selectedPayment.members?.full_name || "Unknown Member"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Phone</p>
            <p className="mt-1 font-medium text-white">
              {selectedPayment.members?.phone || "Not available"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Payment Method</p>
            <p className="mt-1 font-medium capitalize text-white">
              {selectedPayment.payment_method.replace("_", " ")}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Payment Status</p>
            <span
              className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-medium capitalize ${getStatusStyle(
                selectedPayment.payment_status
              )}`}
            >
              {selectedPayment.payment_status}
            </span>
          </div>

          <div>
            <p className="text-xs text-gray-500">Payment Date</p>
            <p className="mt-1 font-medium text-white">
              {new Date(selectedPayment.payment_date).toLocaleDateString("en-IN")}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Transaction Reference</p>
            <p className="mt-1 break-all font-medium text-white">
              {selectedPayment.transaction_reference || "—"}
            </p>
          </div>

        </div>

        <div>
          <p className="text-xs text-gray-500">Payment Notes</p>
          <div className="mt-2 min-h-16 rounded-xl border border-white/10 bg-[#080b12] p-3 text-sm text-gray-300">
            {selectedPayment.notes || "No additional notes"}
          </div>
        </div>

      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={() => setSelectedPayment(null)}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5"
        >
          Close
        </button>

        <button
          type="button"
          onClick={() =>
            router.push(`/payments/${selectedPayment.id}/receipt`)
          }
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
        >
          View Receipt
        </button>
      </div>

    </div>
  </div>
)}
    </main>
  );
}