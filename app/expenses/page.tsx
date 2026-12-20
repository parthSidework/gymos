"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Wallet,
  Search,
  Plus,
  ArrowLeft,
  Loader2,
  AlertCircle,
  IndianRupee,
  CalendarDays,
  TrendingDown,
  Receipt,
  RefreshCw,
  Trash2,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Expense = {
  id: string;
  gym_id: string;
  title: string;
  category: string;
  amount: number;
  payment_method: string;
  expense_date: string;
  vendor_name: string | null;
  description: string | null;
  is_recurring: boolean;
  recurrence_interval: string | null;
  created_at: string;
};

export default function ExpensesPage() {
  const router = useRouter();
  function exportExpensesCSV() {
  if (filteredExpenses.length === 0) {
    setError("No expenses available to export.");
    return;
  }

  const headers = [
    "Expense Title",
    "Category",
    "Amount (INR)",
    "Payment Method",
    "Expense Date",
    "Vendor",
    "Description",
    "Recurring",
    "Recurrence Interval",
  ];

  const escapeCSV = (value: unknown) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const rows = filteredExpenses.map((expense) => [
    expense.title,
    expense.category,
    Number(expense.amount).toFixed(2),
    expense.payment_method,
    expense.expense_date,
    expense.vendor_name || "",
    expense.description || "",
    expense.is_recurring ? "Yes" : "No",
    expense.recurrence_interval || "",
  ]);

  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => row.map(escapeCSV).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `GymOS-Expenses-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchExpenses();
  }, []);

  async function fetchExpenses() {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const {
        data: userData,
        error: userError,
      } = await supabase.auth.getUser();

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
          "You don't have permission to manage expenses."
        );
      }

      const { data, error: expensesError } = await supabase
        .from("expenses")
        .select(`
          id,
          gym_id,
          title,
          category,
          amount,
          payment_method,
          expense_date,
          vendor_name,
          description,
          is_recurring,
          recurrence_interval,
          created_at
        `)
        .eq("gym_id", gymUser.gym_id)
        .order("expense_date", { ascending: false });

      if (expensesError) {
        throw new Error(expensesError.message);
      }

      setExpenses((data || []) as Expense[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load expenses."
      );
    } finally {
      setLoading(false);
    }
  }
  async function deleteExpense(expenseId: string) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this expense? This action cannot be undone."
  );

  if (!confirmed) return;

  setDeletingId(expenseId);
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
      throw new Error("You don't have permission to delete expenses.");
    }

    const { error: deleteError } = await supabase
      .from("expenses")
      .delete()
      .eq("id", expenseId)
      .eq("gym_id", gymUser.gym_id);

    if (deleteError) {
      throw new Error(deleteError.message);
    }

    setExpenses((previous) =>
      previous.filter((expense) => expense.id !== expenseId)
    );
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Unable to delete expense."
    );
  } finally {
    setDeletingId(null);
  }
}

function applyDatePreset(preset: string) {
  const today = new Date();

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const firstDay = (year: number, month: number) =>
    new Date(year, month, 1);

  let start = new Date();
  let end = today;

  if (preset === "this_month") {
    start = firstDay(today.getFullYear(), today.getMonth());
  } else if (preset === "last_month") {
    start = firstDay(today.getFullYear(), today.getMonth() - 1);
    end = new Date(today.getFullYear(), today.getMonth(), 0);
  } else if (preset === "last_3_months") {
    start = firstDay(today.getFullYear(), today.getMonth() - 2);
  } else if (preset === "this_year") {
    start = new Date(today.getFullYear(), 0, 1);
  }

  setStartDate(formatDate(start));
  setEndDate(formatDate(end));
}

  const filteredExpenses = expenses.filter((expense) => {
  const searchTerm = search.toLowerCase();

  const matchesSearch =
    expense.title.toLowerCase().includes(searchTerm) ||
    expense.category.toLowerCase().includes(searchTerm) ||
    expense.vendor_name?.toLowerCase().includes(searchTerm);

  const matchesCategory =
    categoryFilter === "all" ||
    expense.category === categoryFilter;

  const matchesStartDate =
    !startDate || expense.expense_date >= startDate;

  const matchesEndDate =
    !endDate || expense.expense_date <= endDate;

  return (
    matchesSearch &&
    matchesCategory &&
    matchesStartDate &&
    matchesEndDate
  );
});

  const totalExpenses = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0
  );

  const [currentMonth, setCurrentMonth] = useState("");

useEffect(() => {
  setCurrentMonth(new Date().toISOString().slice(0, 7));
}, []);

const monthlyExpenses = expenses
  .filter((expense) =>
    expense.expense_date.startsWith(currentMonth)
  )
  .reduce(
    (sum, expense) => sum + Number(expense.amount),
    0
  );

  const recurringCount = expenses.filter(
    (expense) => expense.is_recurring
  ).length;

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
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
                <Wallet size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-bold md:text-3xl">
                  Expenses
                </h1>

                <p className="text-sm text-gray-400">
                  Track and manage your gym expenses
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
  <button
    onClick={exportExpensesCSV}
    disabled={loading || filteredExpenses.length === 0}
    className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3 font-semibold text-emerald-400 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
  >
    <Download size={18} />
    Export CSV
  </button>

  <button
    onClick={() => router.push("/expenses/new")}
    className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-500"
  >
    <Plus size={18} />
    Add Expense
  </button>
</div>
        </div>

        {/* Statistics */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Total Expenses
              </p>
              <IndianRupee className="text-red-400" size={20} />
            </div>

            <h2 className="mt-3 text-2xl font-bold text-red-400">
              {formatCurrency(totalExpenses)}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                This Month
              </p>
              <CalendarDays className="text-blue-400" size={20} />
            </div>

            <h2 className="mt-3 text-2xl font-bold">
              {formatCurrency(monthlyExpenses)}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Recurring Expenses
              </p>
              <RefreshCw className="text-purple-400" size={20} />
            </div>

            <h2 className="mt-3 text-2xl font-bold">
              {recurringCount}
            </h2>
          </div>

        </div>

        {/* Search */}
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-white/10 bg-[#111722] px-4 py-3">
          <Search size={19} className="text-gray-500" />

          <input
            type="text"
            placeholder="Search expense, category or vendor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
          />
        </div>

        {/* Advanced Filters */}
<div className="mb-6 rounded-2xl border border-white/10 bg-[#111722] p-5">

  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
    <h3 className="font-semibold text-white">
      Filter Expenses
    </h3>

    <button
      onClick={() => {
        setSearch("");
        setCategoryFilter("all");
        setStartDate("");
        setEndDate("");
      }}
      className="text-sm font-medium text-blue-400 hover:text-blue-300"
    >
      Reset Filters
    </button>
  </div>

  {/* Category and Date Inputs */}
  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

    <div>
      <label className="mb-2 block text-xs text-gray-400">
        Category
      </label>

      <select
        value={categoryFilter}
        onChange={(e) => setCategoryFilter(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-[#080b12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
      >
        <option value="all">All Categories</option>
        <option value="rent">Rent</option>
        <option value="salary">Salary</option>
        <option value="electricity">Electricity</option>
        <option value="water">Water</option>
        <option value="equipment">Equipment</option>
        <option value="maintenance">Maintenance</option>
        <option value="marketing">Marketing</option>
        <option value="cleaning">Cleaning</option>
        <option value="internet">Internet</option>
        <option value="supplies">Supplies</option>
        <option value="other">Other</option>
      </select>
    </div>

    <div>
      <label className="mb-2 block text-xs text-gray-400">
        Start Date
      </label>

      <input
        type="date"
        value={startDate}
        max={endDate || undefined}
        onChange={(e) => setStartDate(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-[#080b12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
      />
    </div>

    <div>
      <label className="mb-2 block text-xs text-gray-400">
        End Date
      </label>

      <input
        type="date"
        value={endDate}
        min={startDate || undefined}
        onChange={(e) => setEndDate(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-[#080b12] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
      />
    </div>

  </div>

  {/* Quick Date Presets */}
  <div className="mt-5">
    <p className="mb-3 text-xs text-gray-400">
      Quick Date Filters
    </p>

    <div className="flex flex-wrap gap-2">

      {[
        { label: "This Month", value: "this_month" },
        { label: "Last Month", value: "last_month" },
        { label: "Last 3 Months", value: "last_3_months" },
        { label: "This Year", value: "this_year" },
      ].map((preset) => (
        <button
          key={preset.value}
          onClick={() => applyDatePreset(preset.value)}
          className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-gray-300 transition hover:border-blue-500/40 hover:bg-blue-500/10 hover:text-blue-400"
        >
          {preset.label}
        </button>
      ))}

    </div>
  </div>

</div>

        {/* Results */}
        <div className="mb-5">
          <p className="text-sm text-gray-400">
            Showing{" "}
            <span className="font-semibold text-white">
              {filteredExpenses.length}
            </span>{" "}
            of {expenses.length} expenses
          </p>
        </div>

        {/* Expense History */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">

          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="font-semibold">
              Expense History
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              All recorded gym expenses
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-gray-400">
              <Loader2 className="animate-spin" size={22} />
              Loading expenses...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center py-16 text-center">
              <AlertCircle size={30} className="mb-3 text-red-400" />

              <p className="font-medium text-red-400">
                Unable to load expenses
              </p>

              <p className="mt-2 max-w-lg px-4 text-sm text-gray-500">
                {error}
              </p>

              <button
                onClick={fetchExpenses}
                className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm"
              >
                Try Again
              </button>
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div className="py-20 text-center">
              <Receipt
                size={38}
                className="mx-auto mb-4 text-gray-600"
              />

              <h3 className="font-semibold">
                No expenses found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Record your first expense to see it here.
              </p>

              <button
                onClick={() => router.push("/expenses/new")}
                className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold"
              >
                Add Expense
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.02] text-gray-400">
                  <tr>
                    <th className="px-5 py-4">Expense</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Method</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Type</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredExpenses.map((expense) => (
                    <tr
                      key={expense.id}
                      className="border-b border-white/5 transition hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium">
                          {expense.title}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {expense.vendor_name || "No vendor"}
                        </p>
                      </td>

                      <td className="px-5 py-4 capitalize text-gray-300">
                        {expense.category}
                      </td>

                      <td className="px-5 py-4 font-semibold text-red-400">
                        {formatCurrency(Number(expense.amount))}
                      </td>

                      <td className="px-5 py-4 capitalize text-gray-300">
                        {expense.payment_method.replace("_", " ")}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {new Date(
                          expense.expense_date
                        ).toLocaleDateString("en-IN")}
                      </td>

                      <td className="px-5 py-4">
                        {expense.is_recurring ? (
                          <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs text-purple-400">
                            Recurring
                          </span>
                        ) : (
                          <span className="rounded-full bg-gray-500/10 px-3 py-1 text-xs text-gray-400">
                            One-time
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
  <div className="flex items-center gap-2">
    <button
      onClick={() =>
        router.push(`/expenses/${expense.id}/edit`)
      }
      className="rounded-lg border border-blue-500/20 px-3 py-2 text-xs font-medium text-blue-400 transition hover:bg-blue-500/10"
    >
      Edit
    </button>

    <button
      onClick={() => deleteExpense(expense.id)}
      disabled={deletingId === expense.id}
      className="flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
    >
      {deletingId === expense.id ? (
        <Loader2 size={14} className="animate-spin" />
      ) : (
        <Trash2 size={14} />
      )}
      Delete
    </button>
  </div>
</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}