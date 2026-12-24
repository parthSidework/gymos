"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  IndianRupee,
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle,
  RefreshCw,
  FileText,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Member = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  is_archived: boolean;
};

type Payment = {
  id: string;
  amount: number;
  payment_method: string;
  payment_status: string;
  transaction_reference: string | null;
  payment_date: string;
  notes: string | null;
};

function MemberPaymentsContent() {
  const params = useParams();
  const router = useRouter();

  const memberId = params.id as string;

  const [member, setMember] = useState<Member | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchPaymentHistory();
  }, [memberId]);

  async function fetchPaymentHistory() {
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

      // Get the authenticated user's gym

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

      const { data: memberData, error: memberError } =
        await supabase
          .from("members")
          .select("id, full_name, phone, email, is_archived")
          .eq("id", memberId)
          .eq("gym_id", gymId)
          .maybeSingle();

      if (memberError) {
        throw new Error(memberError.message);
      }

      if (!memberData) {
        throw new Error("Member not found.");
      }

      setMember(memberData as Member);

      const { data: paymentData, error: paymentError } =
        await supabase
          .from("payments")
          .select(`
            id,
            amount,
            payment_method,
            payment_status,
            transaction_reference,
            payment_date,
            notes
          `)
          .eq("member_id", memberId)
          .eq("gym_id", gymId)
          .order("payment_date", { ascending: false });

      if (paymentError) {
        throw new Error(paymentError.message);
      }

      setPayments((paymentData || []) as Payment[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load payment history."
      );
    } finally {
      setLoading(false);
    }
  }

  const totalPaid = payments
    .filter((p) => p.payment_status === "paid")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const totalPending = payments
    .filter((p) => p.payment_status === "pending")
    .reduce((sum, p) => sum + Number(p.amount), 0);

    const totalRefunded = payments
  .filter((p) => p.payment_status === "refunded")
  .reduce((sum, p) => sum + Number(p.amount), 0);

  const successfulPayments = payments.filter(
    (p) => p.payment_status === "paid"
  ).length;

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

        <button
          onClick={() => router.push("/members")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Members
        </button>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-32 text-gray-400">
            <Loader2 size={22} className="animate-spin" />
            Loading payment history...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6 text-red-400">
            <AlertCircle className="mb-3" size={25} />
            {error}

            <button
              onClick={fetchPaymentHistory}
              className="mt-4 block rounded-lg bg-red-500/20 px-4 py-2 text-sm"
            >
              Try Again
            </button>
          </div>
        ) : member ? (
          <>
            {/* Header */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                  <CreditCard size={26} />
                </div>

                <div>
                  <h1 className="text-2xl font-bold md:text-3xl">
                    Payment History
                  </h1>

                  <p className="mt-1 text-sm text-gray-400">
                    {member.full_name}
                    {member.phone ? ` • ${member.phone}` : ""}
                  </p>
                </div>
              </div>

              {!member.is_archived && (
  <button
    onClick={() => router.push("/payments/new")}
    className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500"
  >
    <CreditCard size={17} />
    Record Payment
  </button>
)}
            </div>

            {/* Statistics */}
            <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

              <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">
                    Total Paid
                  </p>
                  <IndianRupee size={20} className="text-green-400" />
                </div>

                <h2 className="mt-3 text-2xl font-bold text-green-400">
                  {formatCurrency(totalPaid)}
                </h2>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">
                    Pending Amount
                  </p>
                  <Clock size={20} className="text-yellow-400" />
                </div>

                <h2 className="mt-3 text-2xl font-bold text-yellow-400">
                  {formatCurrency(totalPending)}
                </h2>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
  <div className="flex items-center justify-between">
    <p className="text-sm text-gray-400">
      Total Refunded
    </p>
    <RefreshCw size={20} className="text-purple-400" />
  </div>

  <h2 className="mt-3 text-2xl font-bold text-purple-400">
    {formatCurrency(totalRefunded)}
  </h2>
</div>

              <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">
                    Successful Transactions
                  </p>
                  <CheckCircle2 size={20} className="text-blue-400" />
                </div>

                <h2 className="mt-3 text-2xl font-bold">
                  {successfulPayments}
                </h2>
              </div>

            </div>

            {/* Payment Table */}
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">

              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div>
                  <h2 className="font-semibold">
                    Transaction History
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    {payments.length} transactions
                  </p>
                </div>

                <button
                  onClick={fetchPaymentHistory}
                  className="rounded-lg border border-white/10 p-2 text-gray-400 hover:text-white"
                  title="Refresh"
                >
                  <RefreshCw size={16} />
                </button>
              </div>

              {payments.length === 0 ? (
                <div className="py-20 text-center">
                  <CreditCard
                    size={38}
                    className="mx-auto mb-4 text-gray-600"
                  />

                  <h3 className="font-semibold">
                    No payments recorded
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    This member has no payment transactions yet.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">

                    <thead className="border-b border-white/10 text-gray-400">
                      <tr>
                        <th className="px-5 py-4">Amount</th>
                        <th className="px-5 py-4">Method</th>
                        <th className="px-5 py-4">Date</th>
                        <th className="px-5 py-4">Reference</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {payments.map((payment) => (
                        <tr
                          key={payment.id}
                          className="border-b border-white/5 hover:bg-white/[0.02]"
                        >
                          <td className="px-5 py-4 font-semibold">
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
                            <button
                              onClick={() =>
                                router.push(
                                  `/payments/${payment.id}/receipt`
                                )
                              }
                              className="inline-flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-400 transition hover:bg-blue-500/20"
                            >
                              <FileText size={15} />
                              View Receipt
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>

                  </table>
                </div>
              )}

            </div>
          </>
        ) : null}

      </div>
    </main>
  );
}

export default function MemberPaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-400">
          <Loader2 className="mr-3 animate-spin" size={22} />
          Loading...
        </div>
      }
    >
      <MemberPaymentsContent />
    </Suspense>
  );
}