"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  CreditCard,
  History,
  UserRound,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type Member = {
  id: string;
  full_name: string;
  phone: string | null;
  membership_plan: string | null;
  membership_end: string | null;
  status: string;
};

type Membership = {
  id: string;
  plan_name_snapshot: string;
  duration_days_snapshot: number;
  price_snapshot: number;
  start_date: string;
  end_date: string;
  status: string;
  created_at: string;
};

function formatDate(date: string | null) {
  if (!date) return "Not available";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyle(status: string) {
  switch (status) {
    case "active":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    case "renewed":
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    case "expired":
      return "bg-amber-500/10 text-amber-400 border-amber-500/20";
    case "cancelled":
      return "bg-red-500/10 text-red-400 border-red-500/20";
    default:
      return "bg-gray-500/10 text-gray-400 border-gray-500/20";
  }
}

function MembershipHistoryContent() {
  const params = useParams();
  const memberId = params.id as string;

  const [member, setMember] = useState<Member | null>(null);
  const [history, setHistory] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHistory() {
      const supabase = createClient();

      const [memberResult, historyResult] = await Promise.all([
        supabase
          .from("members")
          .select(
            "id, full_name, phone, membership_plan, membership_end, status"
          )
          .eq("id", memberId)
          .single(),

        supabase
          .from("member_memberships")
          .select("*")
          .eq("member_id", memberId)
          .order("start_date", { ascending: false }),
      ]);

      if (memberResult.error) {
        setError("Unable to load member: " + memberResult.error.message);
        setLoading(false);
        return;
      }

      if (historyResult.error) {
        setError("Unable to load membership history: " + historyResult.error.message);
        setLoading(false);
        return;
      }

      setMember(memberResult.data);
      setHistory(historyResult.data || []);
      setLoading(false);
    }

    loadHistory();
  }, [memberId]);

  const totalRenewals = history.filter(
    (item) => item.status === "renewed"
  ).length;

  const totalSpent = history.reduce(
    (total, item) => total + Number(item.price_snapshot),
    0
  );

  const activeMembership = history.find(
    (item) => item.status === "active"
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center">
        Loading membership history...
      </div>
    );
  }

  if (error || !member) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white p-8">
        <p className="text-red-400">{error || "Member not found."}</p>
        <Link href="/members" className="text-cyan-400 mt-4 inline-block">
          Back to Members
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-white p-6 md:p-10">
      <div className="max-w-6xl mx-auto">

        <Link
          href="/members"
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8"
        >
          <ArrowLeft size={18} />
          Back to Members
        </Link>

        {/* Header */}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-cyan-500/10 p-3">
                <History className="text-cyan-400" size={26} />
              </div>

              <div>
                <h1 className="text-3xl font-bold">
                  Membership History
                </h1>
                <p className="text-gray-400 mt-1">
                  Complete membership records and renewals.
                </p>
              </div>
            </div>
          </div>

          <Link
            href={`/members/${memberId}/renew`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-black hover:bg-cyan-400"
          >
            <RefreshCw size={18} />
            Renew Membership
          </Link>
        </div>

        {/* Member Information */}

        <div className="rounded-2xl border border-white/10 bg-[#121216] p-6 mb-6">
          <h2 className="text-lg font-semibold mb-5">
            Member Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            <div className="flex items-center gap-3">
              <UserRound className="text-cyan-400" size={23} />
              <div>
                <p className="text-sm text-gray-400">Member Name</p>
                <p className="font-semibold">{member.full_name}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <CreditCard className="text-cyan-400" size={23} />
              <div>
                <p className="text-sm text-gray-400">Current Plan</p>
                <p className="font-semibold">
                  {member.membership_plan || "No plan"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <CalendarDays className="text-cyan-400" size={23} />
              <div>
                <p className="text-sm text-gray-400">Current Expiry</p>
                <p className="font-semibold">
                  {formatDate(member.membership_end)}
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Statistics */}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">

          <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
            <div className="flex justify-between items-center">
              <p className="text-gray-400 text-sm">Total Memberships</p>
              <History className="text-cyan-400" size={21} />
            </div>
            <h2 className="text-3xl font-bold mt-3">{history.length}</h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
            <div className="flex justify-between items-center">
              <p className="text-gray-400 text-sm">Total Renewals</p>
              <RefreshCw className="text-blue-400" size={21} />
            </div>
            <h2 className="text-3xl font-bold mt-3">{totalRenewals}</h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#121216] p-5">
            <div className="flex justify-between items-center">
              <p className="text-gray-400 text-sm">Recorded Membership Value</p>
              <CreditCard className="text-emerald-400" size={21} />
            </div>
            <h2 className="text-3xl font-bold mt-3">
              ₹{totalSpent.toLocaleString("en-IN")}
            </h2>
          </div>

        </div>

        {/* Active Membership */}

        {activeMembership && (
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 mb-8">
            <div className="flex items-center gap-2 text-emerald-400 mb-3">
              <CheckCircle2 size={20} />
              <h2 className="font-semibold">Current Active Membership</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-400">Plan</p>
                <p className="font-semibold">
                  {activeMembership.plan_name_snapshot}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Start Date</p>
                <p className="font-semibold">
                  {formatDate(activeMembership.start_date)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Expiry Date</p>
                <p className="font-semibold">
                  {formatDate(activeMembership.end_date)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* History Table */}

        <div className="rounded-2xl border border-white/10 bg-[#121216] overflow-hidden">

          <div className="p-6 border-b border-white/10">
            <h2 className="text-xl font-semibold">
              Membership Records
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              All previous and current membership records.
            </p>
          </div>

          {history.length === 0 ? (
            <div className="p-10 text-center">
              <History className="mx-auto text-gray-500 mb-4" size={40} />
              <p className="text-gray-300 font-semibold">
                No membership history found.
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Membership records will appear here after registration or renewal.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-white/5 text-gray-400 text-sm">
                  <tr>
                    <th className="p-4">Plan</th>
                    <th className="p-4">Duration</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Start Date</th>
                    <th className="p-4">Expiry Date</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-white/5 hover:bg-white/[0.02]"
                    >
                      <td className="p-4 font-medium">
                        {item.plan_name_snapshot}
                      </td>

                      <td className="p-4 text-gray-300">
                        {item.duration_days_snapshot} days
                      </td>

                      <td className="p-4 text-gray-300">
                        ₹{Number(item.price_snapshot).toLocaleString("en-IN")}
                      </td>

                      <td className="p-4 text-gray-300">
                        {formatDate(item.start_date)}
                      </td>

                      <td className="p-4 text-gray-300">
                        {formatDate(item.end_date)}
                      </td>

                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(item.status)}`}
                        >
                          {item.status === "active" && <CheckCircle2 size={13} />}
                          {item.status === "renewed" && <RefreshCw size={13} />}
                          {item.status === "expired" && <Clock size={13} />}
                          {item.status === "cancelled" && <XCircle size={13} />}
                          {item.status}
                        </span>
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

export default function MembershipHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center">
          Loading membership history...
        </div>
      }
    >
      <MembershipHistoryContent />
    </Suspense>
  );
}