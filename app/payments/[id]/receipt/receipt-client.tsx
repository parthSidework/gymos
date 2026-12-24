"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  FileText,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ReceiptData = {
  id: string;
  gym_id: string;
  receipt_number: string | null;
  member_id: string;
  membership_id: string | null;
  amount: number;
  payment_method: string;
  payment_status: string;
  transaction_reference: string | null;
  payment_date: string;
  notes: string | null;
};

type MemberData = {
  full_name: string;
  email: string | null;
  phone: string | null;
};

type MembershipData = {
  plan_name_snapshot: string;
  start_date: string;
  end_date: string;
  status: string;
};
type GymProfileData = {
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
};

export default function ReceiptClient({
  paymentId,
}: {
  paymentId: string;
}) {
  const router = useRouter();

  const [payment, setPayment] = useState<ReceiptData | null>(null);
  const [member, setMember] = useState<MemberData | null>(null);
  const [membership, setMembership] =
    useState<MembershipData | null>(null);

  const [gymProfile, setGymProfile] = useState<GymProfileData>({
  name: "My Gym",
  email: null,
  phone: null,
  address: null,
});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadReceipt();
  }, [paymentId]);

  async function loadReceipt() {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      // Authenticate user
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.replace("/login");
        return;
      }

      // Identify user's gym
      const { data: gymUser, error: gymUserError } =
        await supabase
          .from("gym_users")
          .select("gym_id")
          .eq("user_id", authData.user.id)
          .single();

      if (gymUserError || !gymUser) {
        throw new Error("Unable to identify your gym account.");
      }

      const gymId = gymUser.gym_id;

      // Fetch payment belonging to this gym
      const { data: paymentData, error: paymentError } =
        await supabase
          .from("payments")
          .select(`
            id,
            gym_id,
            receipt_number,
            member_id,
            membership_id,
            amount,
            payment_method,
            payment_status,
            transaction_reference,
            payment_date,
            notes
          `)
          .eq("id", paymentId)
          .eq("gym_id", gymId)
          .single();

      if (paymentError || !paymentData) {
        throw new Error(
          "Payment not found or you don't have permission to view it."
        );
      }

      setPayment(paymentData as ReceiptData);

      // Fetch gym profile
      const { data: gymData, error: gymError } =
  await supabase
    .from("gyms")
    .select("name, email, phone, address")
    .eq("id", gymId)
    .single();

if (gymError || !gymData) {
  throw new Error("Unable to load gym profile.");
}

setGymProfile({
  name: gymData.name || "My Gym",
  email: gymData.email || null,
  phone: gymData.phone || null,
  address: gymData.address || null,
});

      if (gymError) {
        throw gymError;
      }

      // Fetch member details
      const { data: memberData, error: memberError } =
        await supabase
          .from("members")
          .select("full_name, email, phone")
          .eq("id", paymentData.member_id)
          .eq("gym_id", gymId)
          .single();

      if (memberError || !memberData) {
        throw new Error("Member information could not be loaded.");
      }

      setMember(memberData as MemberData);

      // Fetch linked membership
      if (paymentData.membership_id) {
        const { data: membershipData, error: membershipError } =
          await supabase
            .from("member_memberships")
            .select(`
              plan_name_snapshot,
              start_date,
              end_date,
              status
            `)
            .eq("id", paymentData.membership_id)
            .eq("gym_id", gymId)
            .eq("member_id", paymentData.member_id)
            .maybeSingle();

        if (membershipError) {
          throw membershipError;
        }

        setMembership(membershipData as MembershipData | null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load receipt."
      );
    } finally {
      setLoading(false);
    }
  }

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  }

  function formatDate(value: string) {
    return new Date(
      `${value.slice(0, 10)}T12:00:00`
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  function getStatusStyle(status: string) {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "failed":
        return "bg-red-100 text-red-700";
      case "refunded":
        return "bg-purple-100 text-purple-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-300">
        <Loader2 className="mr-3 animate-spin" size={24} />
        Loading receipt...
      </main>
    );
  }

  if (error || !payment || !member) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#080b12] px-5 text-center text-white">
        <AlertCircle size={40} className="mb-4 text-red-400" />

        <h2 className="text-xl font-bold">
          Unable to display receipt
        </h2>

        <p className="mt-3 max-w-md text-sm text-gray-400">
          {error || "Receipt information is unavailable."}
        </p>

        <button
          onClick={() => router.push("/payments")}
          className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold"
        >
          Back to Payments
        </button>
      </main>
    );
  }

  const receiptReference =
       payment.receipt_number || "Receipt number unavailable";

  return (
    <main className="min-h-screen bg-[#080b12] px-4 py-8 text-white">

      {/* Actions */}
      <div className="mx-auto mb-6 flex max-w-3xl items-center justify-between print:hidden">

        <button
          onClick={() => router.push("/payments")}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Payments
        </button>

        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500"
        >
          <Printer size={17} />
          Print / Save PDF
        </button>

      </div>

      {/* Receipt */}
      <div
        id="receipt"
        className="mx-auto max-w-3xl rounded-2xl bg-white p-6 text-gray-900 shadow-2xl sm:p-10 print:max-w-none print:rounded-none print:p-0 print:shadow-none"
      >

        {/* Premium Receipt Header */}
<div className="flex flex-col justify-between gap-6 border-b-2 border-blue-600 pb-8 sm:flex-row">

  <div>
    <div className="flex items-center gap-3">
      <div className="rounded-xl bg-blue-600 p-3 text-white shadow-lg shadow-blue-200">
        <FileText size={26} />
      </div>

      <div>
        <h1 className="text-3xl font-black tracking-tight">
          Gym<span className="text-blue-600">OS</span>
        </h1>

        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gray-400">
          Gym Management Platform
        </p>
      </div>
    </div>

    <h2 className="mt-7 text-2xl font-extrabold tracking-tight text-gray-900">
  {gymProfile.name}
</h2>

<div className="mt-2 space-y-1 text-sm text-gray-500">
  {gymProfile.address && (
    <p>{gymProfile.address}</p>
  )}

  {gymProfile.phone && (
    <p>Phone: {gymProfile.phone}</p>
  )}

  {gymProfile.email && (
    <p>Email: {gymProfile.email}</p>
  )}
</div>

    <p className="mt-1 text-sm font-medium text-gray-500">
      Membership & Payment Receipt
    </p>
  </div>

  <div className="rounded-2xl bg-gray-50 p-5 sm:min-w-56 sm:text-right">
    <p
  className={`text-xs font-bold uppercase tracking-[0.2em] ${
    payment.payment_status === "paid"
      ? "text-blue-600"
      : payment.payment_status === "pending"
      ? "text-yellow-600"
      : payment.payment_status === "failed"
      ? "text-red-600"
      : "text-purple-600"
  }`}
>
  {payment.payment_status === "paid"
    ? "Official Receipt"
    : payment.payment_status === "pending"
    ? "Payment Pending"
    : payment.payment_status === "failed"
    ? "Payment Failed"
    : payment.payment_status === "refunded"
    ? "Refund Record"
    : "Payment Record"}
</p>

    <h2 className="mt-2 text-3xl font-black tracking-wider text-gray-900">
      RECEIPT
    </h2>

    <div className="mt-4 border-t border-gray-200 pt-3">
      <p className="text-xs font-medium text-gray-500">
        Receipt Reference
      </p>

      <p className="mt-1 break-all text-sm font-bold text-gray-900">
        {receiptReference}
      </p>

      <p className="mt-3 text-xs font-medium text-gray-500">
        Payment Date
      </p>

      <p className="mt-1 font-bold text-gray-900">
        {formatDate(payment.payment_date)}
      </p>
    </div>
  </div>

</div>

        {/* Status */}
        <div className="my-7 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-4">

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Payment Status
            </p>

            <span
              className={`mt-2 inline-block rounded-full px-4 py-2 text-sm font-bold capitalize ${getStatusStyle(payment.payment_status)}`}
            >
              {payment.payment_status}
            </span>
          </div>

          {payment.payment_status === "paid" ? (
            <CheckCircle2 size={34} className="text-green-600" />
          ) : payment.payment_status === "pending" ? (
            <Clock size={34} className="text-yellow-600" />
          ) : (
            <RefreshCw size={34} className="text-gray-500" />
          )}

        </div>

        {/* Member */}
        <section className="mb-8">

          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-500">
            Member Information
          </h3>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

            <div>
              <p className="text-xs text-gray-500">Member Name</p>
              <p className="mt-1 font-semibold">{member.full_name}</p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Phone</p>
              <p className="mt-1 font-semibold">
                {member.phone || "Not provided"}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Email</p>
              <p className="mt-1 font-semibold">
                {member.email || "Not provided"}
              </p>
            </div>

          </div>

        </section>

        {/* Membership */}
        <section className="mb-8">

          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-500">
            Membership Information
          </h3>

          {membership ? (
            <div className="grid grid-cols-1 gap-5 rounded-xl border border-gray-200 p-5 sm:grid-cols-2">

              <div>
                <p className="text-xs text-gray-500">Membership Plan</p>
                <p className="mt-1 font-semibold">
                  {membership.plan_name_snapshot}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Membership Status</p>
                <p className="mt-1 font-semibold capitalize">
                  {membership.status}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Start Date</p>
                <p className="mt-1 font-semibold">
                  {formatDate(membership.start_date)}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">End Date</p>
                <p className="mt-1 font-semibold">
                  {formatDate(membership.end_date)}
                </p>
              </div>

            </div>
          ) : (
            <p className="rounded-xl bg-gray-50 p-5 text-sm text-gray-500">
              No membership was linked to this payment.
            </p>
          )}

        </section>

        {/* Payment Details */}
        <section className="mb-8">

          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-500">
            Payment Details
          </h3>

          <div className="overflow-hidden rounded-xl border border-gray-200">

            <div className="flex justify-between gap-4 border-b border-gray-200 p-4">
              <span className="text-gray-500">Payment Method</span>
              <span className="font-semibold capitalize">
                {payment.payment_method.replace("_", " ")}
              </span>
            </div>

            <div className="flex justify-between gap-4 border-b border-gray-200 p-4">
              <span className="text-gray-500">Transaction Reference</span>
              <span className="break-all text-right font-semibold">
                {payment.transaction_reference || "Not provided"}
              </span>
            </div>

            <div className="flex justify-between gap-4 bg-gray-50 p-5">
              <span className="font-bold">Total Amount</span>
              <span className="text-xl font-black text-blue-700">
                {formatCurrency(Number(payment.amount))}
              </span>
            </div>

          </div>

        </section>

        {payment.notes && (
          <section className="mb-8">
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-gray-500">
              Notes
            </h3>

            <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-700">
              {payment.notes}
            </p>
          </section>
        )}

        {/* Footer */}
        <div className="border-t border-gray-200 pt-7 text-center">

          <p className="font-bold">
            Thank you for choosing {gymProfile.name}!
          </p>

          <p className="mt-2 text-xs text-gray-500">
            Generated through GymOS Gym Management Platform.
          </p>

          <p className="mt-1 text-xs text-gray-400">
            This receipt reflects the payment status displayed above.
          </p>

        </div>

      </div>

      {/* Print styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }

          body {
            background: white !important;
          }

          body * {
            visibility: hidden;
          }

          #receipt,
          #receipt * {
            visibility: visible;
          }

          #receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            color: #111827 !important;
            background: white !important;
          }
        }
      `}</style>

    </main>
  );
}