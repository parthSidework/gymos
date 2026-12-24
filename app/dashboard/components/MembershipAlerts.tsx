
"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Clock,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Member = {
  id: string;
  full_name: string;
  phone: string | null;
  membership_plan: string | null;
  membership_end: string | null;
  status: string;
};

export default function MembershipAlerts({
  gymId,
}: {
  gymId: string;
}) {
  const router = useRouter();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Store dates in state to avoid prerendering issues
  const [today, setToday] = useState<string | null>(null);
  const [lastDate, setLastDate] = useState<string | null>(null);

  function getLocalDate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function getCalendarDayDifference(
  fromDate: string,
  toDate: string
): number {
  const [fromYear, fromMonth, fromDay] = fromDate.split("-").map(Number);
  const [toYear, toMonth, toDay] = toDate.split("-").map(Number);

  const from = Date.UTC(fromYear, fromMonth - 1, fromDay);
  const to = Date.UTC(toYear, toMonth - 1, toDay);

  return Math.round((to - from) / 86400000);
}

  // Calculate dates after component mounts
  useEffect(() => {
    const now = new Date();

    setToday(getLocalDate(now));

    const nextSevenDays = new Date(now);
    nextSevenDays.setDate(nextSevenDays.getDate() + 7);

    setLastDate(getLocalDate(nextSevenDays));
  }, []);

  useEffect(() => {
  if (today && lastDate && gymId) {
    fetchMembershipAlerts();
  }
}, [today, lastDate, gymId]);

  async function fetchMembershipAlerts() {
    if (!today || !lastDate) return;

    setLoading(true);
    setError("");

    const supabase = createClient();

    const {
  data: { session },
} = await supabase.auth.getSession();

if (!session?.user) {
  setError("Please log in to view membership alerts.");
  setLoading(false);
  return;
}

    const { data, error } = await supabase
      .from("members")
      .select(
        "id, full_name, phone, membership_plan, membership_end, status"
      )
      .eq("gym_id", gymId)
      .eq("is_archived", false)
      .or(`membership_end.lte.${lastDate},status.eq.expired`)
      .order("membership_end", { ascending: true });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setMembers(data || []);
    setLoading(false);
  }

  // Wait until dates are initialized
  if (!today || !lastDate) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#111722] p-6 text-sm text-gray-400">
        Loading membership alerts...
      </div>
    );
  }

  const expiredMembers = members.filter(
  (member) =>
    member.status === "expired" ||
    (member.membership_end && member.membership_end < today)
);

  const expiringMembers = members
  .filter(
    (member) =>
      member.status === "active" &&
      member.membership_end &&
      member.membership_end >= today &&
      member.membership_end <= lastDate
  )
  .sort((a, b) => {
    return (
      new Date(`${a.membership_end}T00:00:00`).getTime() -
      new Date(`${b.membership_end}T00:00:00`).getTime()
    );
  });

  const criticalRenewals = expiringMembers.filter((member) => {
  if (!member.membership_end) return false;

  const daysRemaining = getCalendarDayDifference(
    today,
    member.membership_end
  );

  return daysRemaining <= 1;
}).length;

  function MemberRow({
  member,
  type,
}: {
  member: Member;
  type: "expired" | "expiring";
}) {
  const daysRemaining =
  member.membership_end && today
    ? getCalendarDayDifference(today, member.membership_end)
    : null;

  return (
    <div className="rounded-xl border-b border-white/[0.05] px-3 py-4 transition-colors duration-200 last:border-0 hover:bg-white/[0.025]">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">
            {member.full_name}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            {member.membership_plan || "No plan"} ·{" "}
            {member.phone || "No phone"}
          </p>

          <p className={`mt-1 text-xs ${
            type === "expired" ? "text-red-400" : "text-yellow-400"
          }`}>
            {type === "expired"
              ? "Membership expired"
              : daysRemaining === 0
                ? "Expires today"
                : daysRemaining === 1
                  ? "Expires tomorrow"
                  : `${daysRemaining} days remaining`}
          </p>
        </div>

        <span className="shrink-0 text-xs text-gray-400">
          {member.membership_end}
        </span>
      </div>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => router.push(`/members/${member.id}/edit?id=${member.id}`)}
          className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-gray-300 transition-all hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
        >
          View Profile
          <ArrowUpRight size={13} />
        </button>

        <button
          type="button"
          onClick={() => router.push(`/members/${member.id}/renew`)}
          className="flex items-center gap-1.5 rounded-xl border border-blue-500/20 bg-blue-500/10 px-3.5 py-2.5 text-xs font-semibold text-blue-300 transition-all hover:border-blue-500/40 hover:bg-blue-500/20"
        >
          <RefreshCw size={13} />
          Renew
        </button>
      </div>
    </div>
  );
}

  if (loading) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#111722] p-6 text-sm text-gray-400">
        Loading membership alerts...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-[#111722] p-6">
        <p className="text-sm text-red-400">{error}</p>

        <button
          onClick={fetchMembershipAlerts}
          className="mt-3 text-sm text-blue-400"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* Membership Alert Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-3xl border border-red-500/15 bg-gradient-to-br from-[#29191D] via-[#1B1820] to-[#111722] p-5 shadow-lg shadow-black/10 transition-all duration-300 hover:border-red-500/30">
          <p className="text-sm text-gray-400">Critical Renewals</p>
          <p className="mt-2 text-3xl font-bold text-red-400">
            {criticalRenewals}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Expiring today or tomorrow
          </p>
        </div>

        <div className="rounded-3xl border border-yellow-500/15 bg-gradient-to-br from-[#292313] via-[#191A20] to-[#111722] p-5 shadow-lg shadow-black/10 transition-all duration-300 hover:border-yellow-500/30">
          <p className="text-sm text-gray-400">Expiring Soon</p>
          <p className="mt-2 text-3xl font-bold text-yellow-400">
            {expiringMembers.length}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Within the next 7 days
          </p>
        </div>

        <div className="rounded-3xl border border-red-500/15 bg-gradient-to-br from-[#29191D] via-[#1B1820] to-[#111722] p-5 shadow-lg shadow-black/10 transition-all duration-300 hover:border-red-500/30">
          <p className="text-sm text-gray-400">Expired Members</p>
          <p className="mt-2 text-3xl font-bold text-red-400">
            {expiredMembers.length}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Require membership renewal
          </p>
        </div>

      </div>

      {/* Existing Membership Alert Cards */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2"></div>

      {/* Expiring Soon */}
      <div className="overflow-hidden rounded-3xl border border-yellow-500/15 bg-gradient-to-br from-[#172131] via-[#131B29] to-[#101620] p-5 shadow-xl shadow-black/10 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-yellow-500/10 p-2">
              <Clock className="h-5 w-5 text-yellow-400" />
            </div>

            <div>
              <h3 className="font-semibold text-white">
                Expiring Soon
              </h3>

              <p className="text-xs text-gray-500">
                Memberships ending within 7 days
              </p>
            </div>
          </div>

          <span className="rounded-lg bg-yellow-500/10 px-3 py-1 text-sm font-semibold text-yellow-400">
            {expiringMembers.length}
          </span>
        </div>

        {expiringMembers.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            No memberships expiring soon.
          </p>
        ) : (
          expiringMembers.slice(0, 5).map((member) => (
  <MemberRow
    key={member.id}
    member={member}
    type="expiring"
  />
))
        )}
      </div>

      {/* Expired Memberships */}
      <div className="overflow-hidden rounded-3xl border border-red-500/15 bg-gradient-to-br from-[#172131] via-[#131B29] to-[#101620] p-5 shadow-xl shadow-black/10 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-red-500/10 p-2">
              <AlertTriangle className="h-5 w-5 text-red-400" />
            </div>

            <div>
              <h3 className="font-semibold text-white">
                Expired Memberships
              </h3>

              <p className="text-xs text-gray-500">
                Memberships that need renewal
              </p>
            </div>
          </div>

          <span className="rounded-lg bg-red-500/10 px-3 py-1 text-sm font-semibold text-red-400">
            {expiredMembers.length}
          </span>
        </div>

        {expiredMembers.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            No expired memberships.
          </p>
        ) : (
          expiredMembers.slice(0, 5).map((member) => (
  <MemberRow
    key={member.id}
    member={member}
    type="expired"
  />
))
        )}
      </div>

    </div>
  );
}
