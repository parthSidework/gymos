"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  IndianRupee,
  Loader2,
  RefreshCw,
  Search,
  Receipt,
  Clock,
  XCircle,
  CheckCircle2,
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

export default function PendingPaymentsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingPaymentId, setUpdatingPaymentId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  async function fetchPayments() {
  setLoading(true);
  setError("");

  try {
    // 1. Verify authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("Please log in to view payments.");
    }

    // 2. Get the user's gym
    const { data: gymUser, error: gymError } = await supabase
      .from("gym_users")
      .select("gym_id, role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (gymError) {
      throw gymError;
    }

    if (!gymUser?.gym_id) {
      throw new Error("No gym is associated with your account.");
    }

    // 3. Fetch only this gym's pending and failed payments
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
      .in("payment_status", ["pending", "failed"])
      .order("payment_date", { ascending: false });

    if (paymentsError) {
      throw paymentsError;
    }

    setPayments((data ?? []) as unknown as Payment[]);
  } catch (err) {
    console.error("PENDING PAYMENTS FETCH FAILED:", err);

    setError(
      err instanceof Error
        ? err.message
        : "Unable to load pending payments."
    );

    setPayments([]);
  } finally {
    setLoading(false);
  }
}

async function handleMarkAsPaid(payment: Payment) {
  const confirmed = window.confirm(
    `Confirm that ${formatCurrency(Number(payment.amount))} has actually been received from ${payment.members?.full_name ?? "this member"}?`
  );

  if (!confirmed) return;

  setUpdatingPaymentId(payment.id);
  setActionMessage("");
  setActionError("");

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("Please log in again.");
    }

    const { data: gymUser, error: gymError } = await supabase
      .from("gym_users")
      .select("gym_id, role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (gymError) throw gymError;

    if (!gymUser?.gym_id) {
      throw new Error("No gym is associated with your account.");
    }

    if (!["owner", "admin"].includes(gymUser.role)) {
      throw new Error("Only gym owners and admins can confirm payments.");
    }

    const { data: updatedPayment, error: updateError } = await supabase
      .from("payments")
      .update({
        payment_status: "paid",
      })
      .eq("id", payment.id)
      .eq("gym_id", gymUser.gym_id)
      .eq("payment_status", "pending")
      .select("id, receipt_number")
      .maybeSingle();

    if (updateError) throw updateError;

    if (!updatedPayment) {
      throw new Error(
        "Payment was not updated. It may have already been processed."
      );
    }

    setActionMessage(
      updatedPayment.receipt_number
        ? `Payment confirmed successfully. Receipt: ${updatedPayment.receipt_number}`
        : "Payment confirmed successfully."
    );

    await fetchPayments();
  } catch (err) {
    console.error("MARK PAYMENT AS PAID FAILED:", err);

    setActionError(
      err instanceof Error
        ? err.message
        : "Unable to confirm payment."
    );
  } finally {
    setUpdatingPaymentId(null);
  }
}

  useEffect(() => {
    fetchPayments();
  }, []);

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const memberName = payment.members?.full_name ?? "";
      const phone = payment.members?.phone ?? "";
      const reference = payment.transaction_reference ?? "";

      const matchesSearch =
        memberName.toLowerCase().includes(search.toLowerCase()) ||
        phone.toLowerCase().includes(search.toLowerCase()) ||
        reference.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        payment.payment_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [payments, search, statusFilter]);

  const pendingPayments = payments.filter(
    (payment) => payment.payment_status === "pending"
  );

  const failedPayments = payments.filter(
    (payment) => payment.payment_status === "failed"
  );

  const pendingAmount = pendingPayments.reduce(
    (total, payment) => total + Number(payment.amount),
    0
  );

  const failedAmount = failedPayments.reduce(
    (total, payment) => total + Number(payment.amount),
    0
  );

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="min-h-screen bg-[#080b12] px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/payments")}
              className="rounded-xl border border-white/10 bg-white/5 p-3 transition hover:bg-white/10"
            >
              <ArrowLeft size={19} />
            </button>

            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Outstanding Payments
              </h1>
              <p className="mt-1 text-sm text-gray-400">
                Track pending and failed member payments.
              </p>
            </div>
          </div>

          <button
            onClick={fetchPayments}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm transition hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm text-gray-400">Pending Amount</p>
              <IndianRupee className="text-yellow-400" size={21} />
            </div>
            <h2 className="text-2xl font-bold">
              {formatCurrency(pendingAmount)}
            </h2>
            <p className="mt-2 text-sm text-yellow-400">
              {pendingPayments.length} pending transactions
            </p>
          </div>

          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm text-gray-400">Failed Amount</p>
              <XCircle className="text-red-400" size={21} />
            </div>
            <h2 className="text-2xl font-bold">
              {formatCurrency(failedAmount)}
            </h2>
            <p className="mt-2 text-sm text-red-400">
              {failedPayments.length} failed transactions
            </p>
          </div>

          <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm text-gray-400">Total Outstanding</p>
              <AlertCircle className="text-blue-400" size={21} />
            </div>
            <h2 className="text-2xl font-bold">
              {formatCurrency(pendingAmount + failedAmount)}
            </h2>
            <p className="mt-2 text-sm text-blue-400">
              {payments.length} transactions to review
            </p>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              size={18}
            />
            <input
              type="text"
              placeholder="Search member, phone or reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#111722] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {actionMessage && (
  <div className="mb-5 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-300">
    {actionMessage}
  </div>
)}

{actionError && (
  <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
    {actionError}
  </div>
)}

        {/* Payments Table */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101620]">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="font-semibold">Payment Records</h2>
            <span className="text-sm text-gray-400">
              {filteredPayments.length} records
            </span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-gray-400">
              <Loader2 className="animate-spin" size={22} />
              Loading payments...
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="py-16 text-center">
              <Receipt className="mx-auto mb-4 text-gray-500" size={35} />
              <h3 className="font-semibold">No outstanding payments</h3>
              <p className="mt-2 text-sm text-gray-400">
                No matching pending or failed payment records were found.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-white/[0.03] text-gray-400">
                  <tr>
                    <th className="px-5 py-4 font-medium">Member</th>
                    <th className="px-5 py-4 font-medium">Amount</th>
                    <th className="px-5 py-4 font-medium">Method</th>
                    <th className="px-5 py-4 font-medium">Date</th>
                    <th className="px-5 py-4 font-medium">Reference</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {filteredPayments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="transition hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium">
                          {payment.members?.full_name ?? "Unknown Member"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {payment.members?.phone ?? "No phone"}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-semibold">
                        {formatCurrency(Number(payment.amount))}
                      </td>

                      <td className="px-5 py-4 capitalize text-gray-300">
                        {payment.payment_method.replace("_", " ")}
                      </td>

                      <td className="px-5 py-4 text-gray-400">
                        {formatDate(payment.payment_date)}
                      </td>

                      <td className="px-5 py-4 text-gray-400">
                        {payment.transaction_reference || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                            payment.payment_status === "pending"
                              ? "bg-yellow-500/10 text-yellow-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {payment.payment_status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
  <div className="flex items-center gap-2">
    {payment.payment_status === "pending" && (
      <button
        onClick={() => handleMarkAsPaid(payment)}
        disabled={updatingPaymentId !== null}
        className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-green-500/30 px-3 py-2 text-xs text-green-400 transition hover:bg-green-500/10 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {updatingPaymentId === payment.id ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <CheckCircle2 size={14} />
        )}
        {updatingPaymentId === payment.id
          ? "Processing..."
          : "Mark as Paid"}
      </button>
    )}

    <button
      onClick={() =>
        router.push(`/members/${payment.member_id}/payments`)
      }
      className="whitespace-nowrap rounded-lg border border-blue-500/30 px-3 py-2 text-xs text-blue-400 transition hover:bg-blue-500/10"
    >
      View History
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
    </div>
  );
}