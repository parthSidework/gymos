"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Member = {
  id: string;
  full_name: string;
  phone: string | null;
};

type Membership = {
  id: string;
  plan_name_snapshot: string;
  price_snapshot: number;
  start_date: string;
  end_date: string;
  status: string;
};

function getLocalDate() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function NewPaymentPage() {
  const router = useRouter();

  const [members, setMembers] = useState<Member[]>([]);
  const [gymId, setGymId] = useState("");
  const [memberships, setMemberships] = useState<Membership[]>([]);

  const [selectedMember, setSelectedMember] = useState("");
  const [selectedMembership, setSelectedMembership] = useState("");

  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [paymentStatus, setPaymentStatus] = useState("paid");
  const [paymentDate, setPaymentDate] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
  setPaymentDate(getLocalDate());
  fetchMembers();
}, []);

  async function fetchMembers() {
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
      setGymId(gymUser.gym_id);

      if (!["owner", "admin"].includes(gymUser.role)) {
        throw new Error(
          "You don't have permission to record payments."
        );
      }

      const { data, error: membersError } = await supabase
  .from("members")
  .select("id, full_name, phone")
  .eq("gym_id", gymUser.gym_id)
  .eq("is_archived", false)
  .order("full_name");

      if (membersError) {
        throw new Error(membersError.message);
      }

      setMembers((data || []) as Member[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load members."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleMemberChange(memberId: string) {
    setSelectedMember(memberId);
    setSelectedMembership("");
    setMemberships([]);
    setAmount("");

    if (!memberId) return;

    if (!gymId) {
  setError("Gym information is not available. Please refresh.");
  return;
}

const supabase = createClient();

const { data, error } = await supabase
  .from("member_memberships")
  .select(
    "id, plan_name_snapshot, price_snapshot, start_date, end_date, status"
  )
  .eq("gym_id", gymId)
  .eq("member_id", memberId)
  .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      return;
    }

    setMemberships((data || []) as Membership[]);
  }

  function handleMembershipChange(membershipId: string) {
    setSelectedMembership(membershipId);

    const membership = memberships.find(
      (item) => item.id === membershipId
    );

    if (membership) {
      setAmount(String(membership.price_snapshot));
    } else {
      setAmount("");
    }
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const numericAmount = Number(amount);

    if (!selectedMember) {
      setError("Please select a member.");
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Please enter a valid payment amount.");
      return;
    }

    if (!paymentDate) {
      setError("Please select a payment date.");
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

      if (gymError || !gymUser) {
        throw new Error("Gym account not found.");
      }

      if (!["owner", "admin"].includes(gymUser.role)) {
        throw new Error(
          "You don't have permission to record payments."
        );
      }

      const selectedMembershipRecord = memberships.find(
        (item) => item.id === selectedMembership
      );

      if (selectedMembership && !selectedMembershipRecord) {
        throw new Error("Please select a valid membership.");
      }

      const { error: insertError } = await supabase
        .from("payments")
        .insert({
          gym_id: gymUser.gym_id,
          member_id: selectedMember,
          membership_id: selectedMembership || null,
          amount: numericAmount,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          payment_date: new Date(
            `${paymentDate}T12:00:00`
          ).toISOString(),
          transaction_reference:
            transactionReference.trim() || null,
          notes: notes.trim() || null,
          created_by: userData.user.id,
        });

      if (insertError) {
        throw new Error(insertError.message);
      }

      setSuccess("Payment recorded successfully!");

      setSelectedMember("");
      setSelectedMembership("");
      setMemberships([]);
      setAmount("");
      setPaymentMethod("upi");
      setPaymentStatus("paid");
      setPaymentDate(getLocalDate());
      setTransactionReference("");
      setNotes("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to record payment."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500";

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-3xl">

        <button
          onClick={() => router.push("/dashboard")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </button>

        <div className="mb-8 flex items-center gap-4">
          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <CreditCard size={27} />
          </div>

          <div>
            <h1 className="text-2xl font-bold md:text-3xl">
              Record Payment
            </h1>

            <p className="mt-1 text-sm text-gray-400">
              Record and manage gym member payments.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
            <CheckCircle2 size={19} />
            {success}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-white/10 bg-[#111722] p-5 md:p-7"
        >

          {/* Member */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Select Member *
            </label>

            <select
              value={selectedMember}
              onChange={(e) => handleMemberChange(e.target.value)}
              disabled={loading}
              required
              className={inputClass}
            >
              <option value="">
                {loading ? "Loading members..." : "Choose a member"}
              </option>

              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.full_name}
                  {member.phone ? ` — ${member.phone}` : ""}
                </option>
              ))}
            </select>

            {!loading && members.length === 0 && (
              <p className="mt-2 text-xs text-yellow-400">
                No members found. Register a member first.
              </p>
            )}
          </div>

          {/* Membership */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Related Membership
            </label>

            <select
              value={selectedMembership}
              onChange={(e) =>
                handleMembershipChange(e.target.value)
              }
              disabled={!selectedMember}
              className={inputClass}
            >
              <option value="">No specific membership</option>

              {memberships.map((membership) => (
                <option
                  key={membership.id}
                  value={membership.id}
                >
                  {membership.plan_name_snapshot} — ₹
                  {Number(membership.price_snapshot).toLocaleString(
                    "en-IN"
                  )}{" "}
                  ({membership.status})
                </option>
              ))}
            </select>

            {selectedMember && memberships.length === 0 && (
              <p className="mt-2 text-xs text-gray-500">
                No membership history found for this member.
              </p>
            )}
          </div>

          {/* Amount */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Payment Amount (₹) *
            </label>

            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className={inputClass}
            />
          </div>

          {/* Payment Method and Status */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Payment Method *
              </label>

              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value)
                }
                className={inputClass}
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="bank_transfer">
                  Bank Transfer
                </option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Payment Status *
              </label>

              <select
                value={paymentStatus}
                onChange={(e) =>
                  setPaymentStatus(e.target.value)
                }
                className={inputClass}
              >
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

          </div>

          {/* Payment Date */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Payment Date *
            </label>

            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
              className={inputClass}
            />
          </div>

          {/* Transaction Reference */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Transaction Reference
            </label>

            <input
              type="text"
              placeholder="UPI transaction ID / reference number"
              value={transactionReference}
              onChange={(e) =>
                setTransactionReference(e.target.value)
              }
              className={inputClass}
            />
          </div>

          {/* Notes */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Notes
            </label>

            <textarea
              rows={3}
              placeholder="Additional payment information..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </div>

          {/* Buttons */}
          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">

            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || loading || members.length === 0}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Saving Payment...
                </>
              ) : (
                <>
                  <CreditCard size={17} />
                  Record Payment
                </>
              )}
            </button>

          </div>

        </form>
      </div>
    </main>
  );
}