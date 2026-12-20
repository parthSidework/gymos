"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Receipt,
  Loader2,
  Save,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const categories = [
  { value: "rent", label: "Rent" },
  { value: "salary", label: "Salary" },
  { value: "electricity", label: "Electricity" },
  { value: "water", label: "Water" },
  { value: "equipment", label: "Equipment" },
  { value: "maintenance", label: "Maintenance" },
  { value: "marketing", label: "Marketing" },
  { value: "cleaning", label: "Cleaning" },
  { value: "internet", label: "Internet" },
  { value: "supplies", label: "Supplies" },
  { value: "other", label: "Other" },
];

const paymentMethods = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "other", label: "Other" },
];

const recurrenceOptions = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
];

export default function NewExpensePage() {
  const router = useRouter();

  const [gymId, setGymId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("rent");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [expenseDate, setExpenseDate] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [description, setDescription] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceInterval, setRecurrenceInterval] = useState("monthly");

  useEffect(() => {
    async function initialize() {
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
            "You don't have permission to add expenses."
          );
        }

        setGymId(gymUser.gym_id);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to initialize expense form."
        );
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, [router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess(false);

    const parsedAmount = Number(amount);

    if (!title.trim()) {
      setError("Please enter an expense title.");
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Enter a valid amount greater than zero.");
      return;
    }

    if (parsedAmount > 9999999999.99) {
      setError("Amount exceeds the allowed limit.");
      return;
    }

    if (!expenseDate) {
      setError("Please select an expense date.");
      return;
    }

    setSaving(true);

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

      if (gymError || !gymUser || gymUser.gym_id !== gymId) {
        throw new Error("Gym authorization could not be verified.");
      }

      if (!["owner", "admin"].includes(gymUser.role)) {
        throw new Error("You are not authorized to add expenses.");
      }

      const { error: insertError } = await supabase
        .from("expenses")
        .insert({
          gym_id: gymUser.gym_id,
          title: title.trim(),
          category,
          amount: parsedAmount,
          payment_method: paymentMethod,
          expense_date: expenseDate,
          vendor_name: vendorName.trim() || null,
          description: description.trim() || null,
          is_recurring: isRecurring,
          recurrence_interval: isRecurring
            ? recurrenceInterval
            : null,
          created_by: userData.user.id,
        });

      if (insertError) {
        throw new Error(insertError.message);
      }

      setSuccess(true);

      setTimeout(() => {
        router.push("/expenses");
        router.refresh();
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save expense."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#080b12] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500";

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-300";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-400">
        <Loader2 className="mr-3 animate-spin" size={22} />
        Loading expense form...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-3xl">

        <button
          onClick={() => router.push("/expenses")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Expenses
        </button>

        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <Receipt size={26} />
          </div>

          <div>
            <h1 className="text-2xl font-bold md:text-3xl">
              Add Expense
            </h1>

            <p className="mt-1 text-sm text-gray-400">
              Record a new gym business expense
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-white/10 bg-[#111722] p-5 md:p-7"
        >

          {/* Basic Details */}
          <div>
            <h2 className="mb-5 text-lg font-semibold">
              Expense Details
            </h2>

            <div className="space-y-5">

              <div>
                <label className={labelClass}>
                  Expense Title *
                </label>

                <input
                  type="text"
                  required
                  maxLength={150}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Monthly Gym Rent"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div>
                  <label className={labelClass}>
                    Amount (₹) *
                  </label>

                  <input
                    type="number"
                    required
                    min="0.01"
                    max="9999999999.99"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Category *
                  </label>

                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={inputClass}
                  >
                    {categories.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div>
                  <label className={labelClass}>
                    Payment Method *
                  </label>

                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className={inputClass}
                  >
                    {paymentMethods.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    Expense Date *
                  </label>

                  <input
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className={inputClass}
                  />
                </div>

              </div>

            </div>
          </div>

          <div className="border-t border-white/10 pt-6">
            <h2 className="mb-5 text-lg font-semibold">
              Additional Information
            </h2>

            <div className="space-y-5">

              <div>
                <label className={labelClass}>
                  Vendor / Paid To
                </label>

                <input
                  type="text"
                  maxLength={150}
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  placeholder="Vendor or recipient name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Description / Notes
                </label>

                <textarea
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Additional details about this expense..."
                  className={inputClass}
                />
              </div>

            </div>
          </div>

          {/* Recurring Expense */}
          <div className="border-t border-white/10 pt-6">
            <div className="flex items-start justify-between gap-4">

              <div>
                <div className="flex items-center gap-2">
                  <RefreshCw size={18} className="text-purple-400" />
                  <h2 className="font-semibold">
                    Recurring Expense
                  </h2>
                </div>

                <p className="mt-1 text-sm text-gray-500">
                  Mark this expense as recurring.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isRecurring}
                onClick={() => setIsRecurring(!isRecurring)}
                className={`relative h-6 w-11 rounded-full transition ${
                  isRecurring ? "bg-blue-600" : "bg-gray-700"
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                    isRecurring ? "left-6" : "left-1"
                  }`}
                />
              </button>

            </div>

            {isRecurring && (
              <div className="mt-5">
                <label className={labelClass}>
                  Recurrence Interval *
                </label>

                <select
                  value={recurrenceInterval}
                  onChange={(e) =>
                    setRecurrenceInterval(e.target.value)
                  }
                  className={inputClass}
                >
                  {recurrenceOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Messages */}
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
              <CheckCircle2 size={19} />
              Expense recorded successfully!
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:justify-end">

            <button
              type="button"
              onClick={() => router.push("/expenses")}
              disabled={saving}
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || success || !gymId}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}

              {saving ? "Saving..." : "Save Expense"}
            </button>

          </div>

        </form>
      </div>
    </main>
  );
}