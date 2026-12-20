"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  Users,
  AlertCircle,
  Loader2,
  Download,
  QrCode,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Html5Qrcode } from "html5-qrcode";

type Member = {
  id: string;
  full_name: string;
  phone: string | null;
  status: string;
  is_archived: boolean;
};

type AttendanceRecord = {
  id: string;
  member_id: string;
  check_in_at: string;
  check_out_at: string | null;
  source: string;
};

type AttendanceEntry = AttendanceRecord & {
  member: Member | null;
};

export default function AttendancePage() {
  const router = useRouter();
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const [qrScannerLoading, setQrScannerLoading] = useState(false);
  const [qrProcessing, setQrProcessing] = useState(false);

  const qrScannerRef = useRef<Html5Qrcode | null>(null);

  const [members, setMembers] = useState<Member[]>([]);
  const [attendance, setAttendance] = useState<AttendanceEntry[]>([]);
  const [historyRecords, setHistoryRecords] = useState<AttendanceEntry[]>([]);
  const [search, setSearch] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [historyDateFilter, setHistoryDateFilter] = useState("30");
  const [historyStatusFilter, setHistoryStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [gymId, setGymId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  useEffect(() => {
  setCurrentTime(new Date());

  const timer = setInterval(() => {
    setCurrentTime(new Date());
  }, 60000);

  return () => clearInterval(timer);
}, []);

  const fetchAttendance = useCallback(async () => {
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
        .select("gym_id")
        .eq("user_id", userData.user.id)
        .maybeSingle();

      if (gymError || !gymUser) {
        throw new Error("Gym account not found.");
      }

      setGymId(gymUser.gym_id);

      const today = new Date();
      const startOfDay = new Date(today);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(today);
      endOfDay.setHours(23, 59, 59, 999);

      const thirtyDaysAgo = new Date(today);
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
      thirtyDaysAgo.setHours(0, 0, 0, 0);

      const [memberResult, attendanceResult, historyResult] = await Promise.all([
        supabase
          .from("members")
          .select("id, full_name, phone, status, is_archived")
          .eq("gym_id", gymUser.gym_id)
          .eq("is_archived", false)
          .order("full_name"),

        supabase
          .from("attendance")
          .select("id, member_id, check_in_at, check_out_at, source")
          .eq("gym_id", gymUser.gym_id)
          .gte("check_in_at", startOfDay.toISOString())
          .lte("check_in_at", endOfDay.toISOString())
          .order("check_in_at", { ascending: false }),
        supabase
          .from("attendance")
          .select("id, member_id, check_in_at, check_out_at, source")
          .eq("gym_id", gymUser.gym_id)
          .gte("check_in_at", thirtyDaysAgo.toISOString())
          .lte("check_in_at", endOfDay.toISOString())
          .order("check_in_at", { ascending: false }),
      ]);

      if (memberResult.error) throw memberResult.error;
      if (attendanceResult.error) throw attendanceResult.error;
      if (historyResult.error) throw historyResult.error;

      const memberList = (memberResult.data || []) as Member[];
      const records = (attendanceResult.data || []) as AttendanceRecord[];
      const history = (historyResult.data || []) as AttendanceRecord[];

      setMembers(memberList);

      const memberMap = new Map(
        memberList.map((member) => [member.id, member])
      );

      setAttendance(
        records.map((record) => ({
          ...record,
          member: memberMap.get(record.member_id) || null,
        }))
      );
      setHistoryRecords(
  history.map((record) => ({
    ...record,
    member: memberMap.get(record.member_id) || null,
  }))
);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load attendance."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  async function handleCheckIn(member: Member) {
    if (!gymId || processing) return;

    setProcessing(member.id);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();

      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/login");
        return;
      }

      if (member.status !== "active" || member.is_archived) {
        throw new Error("This member is not eligible for attendance.");
      }

      const { data: memberships, error: membershipError } =
        await supabase
          .from("member_memberships")
          .select("id, status, start_date, end_date")
          .eq("gym_id", gymId)
          .eq("member_id", member.id)
          .in("status", ["active", "renewed"])
          .lte("start_date", new Date().toISOString().slice(0, 10))
          .gte("end_date", new Date().toISOString().slice(0, 10))
          .limit(1);

      if (membershipError) throw membershipError;

      if (!memberships || memberships.length === 0) {
        throw new Error(
          "No valid membership found. Check the member's membership dates."
        );
      }

      const { error: insertError } = await supabase
        .from("attendance")
        .insert({
          gym_id: gymId,
          member_id: member.id,
          checked_in_by: userData.user.id,
          source: "manual",
        });

      if (insertError) {
        if (insertError.code === "23505") {
          throw new Error("This member is already checked in.");
        }

        throw insertError;
      }

      setSuccess(`${member.full_name} checked in successfully.`);
      await fetchAttendance();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Check-in failed."
      );
    } finally {
      setProcessing(null);
    }
  }

  async function handleCheckOut(record: AttendanceEntry) {
    if (!gymId || processing) return;

    setProcessing(record.id);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();

      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/login");
        return;
      }

      const { data, error: updateError } = await supabase
        .from("attendance")
        .update({
          check_out_at: new Date().toISOString(),
          checked_out_by: userData.user.id,
        })
        .eq("id", record.id)
        .eq("gym_id", gymId)
        .is("check_out_at", null)
        .select("id")
        .maybeSingle();

      if (updateError) throw updateError;

      if (!data) {
        throw new Error("This attendance session is already closed.");
      }

      setSuccess(
        `${record.member?.full_name || "Member"} checked out successfully.`
      );

      await fetchAttendance();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Check-out failed."
      );
    } finally {
      setProcessing(null);
    }
  }

  async function startQrScanner() {
  setError("");
  setSuccess("");
  setQrScannerLoading(true);
  setQrScannerOpen(true);

  try {
    const { Html5Qrcode } = await import("html5-qrcode");

    await new Promise((resolve) => setTimeout(resolve, 300));

    const scanner = new Html5Qrcode("gymos-qr-reader");

    qrScannerRef.current = scanner;

    await scanner.start(
      { facingMode: "environment" },
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
      },
      async (decodedText) => {
        if (qrProcessing) return;

        setQrProcessing(true);
        setProcessing("qr");
        setError("");
        setSuccess("");

        try {
          await scanner.stop();
          await scanner.clear();

          const supabase = createClient();

          const { data, error: scanError } = await supabase.rpc(
            "check_in_member_with_qr",
            { p_token: decodedText }
          );

          if (scanError) throw scanError;

          const result = Array.isArray(data) ? data[0] : data;

          if (!result) {
            throw new Error("Unable to verify this QR code.");
          }

          setSuccess(
            `${result.member_name} checked in successfully using QR.`
          );

          await fetchAttendance();
          setQrScannerOpen(false);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "QR check-in failed."
          );
        } finally {
          qrScannerRef.current = null;
          setProcessing(null);
          setQrProcessing(false);
        }
      },
      () => {}
    );
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to start camera. Check camera permissions."
    );

    setQrScannerOpen(false);
    qrScannerRef.current = null;
  } finally {
    setQrScannerLoading(false);
  }
}

async function stopQrScanner() {
  const scanner = qrScannerRef.current;

  if (scanner) {
    try {
      await scanner.stop();
      await scanner.clear();
    } catch {
      // Scanner may already be stopped.
    }

    qrScannerRef.current = null;
  }

  setQrScannerOpen(false);
  setQrProcessing(false);
}

  const filteredMembers = members.filter((member) => {
    const term = search.toLowerCase();

    return (
      member.full_name.toLowerCase().includes(term) ||
      member.phone?.includes(term)
    );
  });

  const presentRecords = attendance.filter(
    (record) => !record.check_out_at
  );

  const checkedOutRecords = attendance.filter(
    (record) => record.check_out_at
  );

  const checkedInIds = new Set(
    presentRecords.map((record) => record.member_id)
  );

  const now = currentTime ?? new Date(0);
const todayStart = new Date(now);
todayStart.setHours(0, 0, 0, 0);

const yesterdayStart = new Date(todayStart);
yesterdayStart.setDate(yesterdayStart.getDate() - 1);

const historyStart = new Date(todayStart);

if (historyDateFilter === "today") {
  historyStart.setTime(todayStart.getTime());
} else if (historyDateFilter === "yesterday") {
  historyStart.setTime(yesterdayStart.getTime());
} else if (historyDateFilter === "7") {
  historyStart.setDate(historyStart.getDate() - 6);
} else {
  historyStart.setDate(historyStart.getDate() - 29);
}

const filteredHistory = historyRecords.filter((record) => {
  const recordDate = new Date(record.check_in_at);
  const memberName = record.member?.full_name || "Unknown member";

  const matchesDate =
    recordDate >= historyStart &&
    recordDate <= now;

  const matchesSearch = memberName
    .toLowerCase()
    .includes(historySearch.toLowerCase());

  const matchesStatus =
    historyStatusFilter === "all" ||
    (historyStatusFilter === "present" && !record.check_out_at) ||
    (historyStatusFilter === "checked_out" && !!record.check_out_at);

  return matchesDate && matchesSearch && matchesStatus;
});

  const eligibleMembers = filteredMembers.filter(
    (member) =>
      member.status === "active" &&
      !member.is_archived &&
      !checkedInIds.has(member.id)
  );
  function exportAttendanceCsv() {
  if (filteredHistory.length === 0) {
    setError("No attendance records available to export.");
    return;
  }

  const headers = [
    "Member Name",
    "Phone",
    "Check In",
    "Check Out",
    "Status",
    "Source",
  ];

  const rows = filteredHistory.map((record) => [
    record.member?.full_name || "Unknown member",
    record.member?.phone || "",
    new Date(record.check_in_at).toLocaleString("en-IN"),
    record.check_out_at
      ? new Date(record.check_out_at).toLocaleString("en-IN")
      : "",
    record.check_out_at ? "Checked Out" : "Present",
    record.source,
  ]);

  const escapeCsv = (value: string) =>
    `"${value.replace(/"/g, '""')}"`;

  const csvContent = [
    headers,
    ...rows,
  ]
    .map((row) => row.map(escapeCsv).join(","))
    .join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `gymos-attendance-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

  function formatTime(value: string) {
    return new Date(value).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-cyan-400">
              <CalendarDays size={19} />
              <span className="text-sm font-semibold">
                GYMOS MANAGEMENT
              </span>
            </div>

            <h1 className="text-3xl font-bold">
              Attendance
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Manage daily member check-ins and check-outs.
            </p>
          </div>

          <button
            onClick={fetchAttendance}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-4 py-2.5 text-sm text-gray-300 transition hover:border-cyan-500/40 hover:text-cyan-400 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Notifications */}
        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {/* Statistics */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Today's Check-ins
              </p>
              <Activity className="text-cyan-400" size={21} />
            </div>
            <h2 className="mt-3 text-3xl font-bold">
              {attendance.length}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Total attendance sessions today
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Currently Present
              </p>
              <Users className="text-green-400" size={21} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-green-400">
              {presentRecords.length}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Members currently checked in
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Checked Out
              </p>
              <Clock className="text-blue-400" size={21} />
            </div>
            <h2 className="mt-3 text-3xl font-bold text-blue-400">
              {checkedOutRecords.length}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Completed sessions today
            </p>
          </div>
        </div>
        {/* QR Code Scanner */}
<section className="mb-7 overflow-hidden rounded-2xl border border-cyan-500/20 bg-[#111722]">
  <div className="flex flex-wrap items-center justify-between gap-4 p-5">
    <div>
      <div className="flex items-center gap-2">
        <QrCode size={21} className="text-cyan-400" />
        <h2 className="font-semibold">QR Code Check-in</h2>
      </div>

      <p className="mt-2 text-xs text-gray-500">
        Scan a member's personal QR code for automatic attendance.
      </p>
    </div>

    {!qrScannerOpen ? (
      <button
        onClick={startQrScanner}
        disabled={qrScannerLoading || loading}
        className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-black transition hover:bg-cyan-400 disabled:opacity-50"
      >
        {qrScannerLoading ? (
          <Loader2 size={17} className="animate-spin" />
        ) : (
          <QrCode size={17} />
        )}

        {qrScannerLoading ? "Starting Camera..." : "Scan Member QR"}
      </button>
    ) : (
      <button
        onClick={stopQrScanner}
        disabled={qrProcessing}
        className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
      >
        Stop Scanner
      </button>
    )}
  </div>

  {qrScannerOpen && (
    <div className="border-t border-white/10 p-5">
      <div className="mx-auto max-w-md overflow-hidden rounded-xl border border-cyan-500/20 bg-black p-3">
        <div id="gymos-qr-reader" className="w-full" />
      </div>

      <p className="mt-4 text-center text-sm text-gray-400">
        Position the member's QR code inside the camera frame.
      </p>

      {qrProcessing && (
        <div className="mt-4 flex items-center justify-center gap-2 text-sm text-cyan-400">
          <Loader2 size={17} className="animate-spin" />
          Verifying member and recording attendance...
        </div>
      )}
    </div>
  )}
</section>

        {/* Member Check-in */}
        <section className="mb-7 overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">

          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="font-semibold">
              Member Check-in
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Search for an active member to record attendance.
            </p>
          </div>

          <div className="p-5">

            <div className="mb-5 flex items-center gap-3 rounded-xl border border-white/10 bg-[#080b12] px-4 py-3">
              <Search size={19} className="text-gray-500" />

              <input
                type="text"
                placeholder="Search member by name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-600"
              />
            </div>

            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="animate-spin text-cyan-400" />
              </div>
            ) : eligibleMembers.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-500">
                No eligible members available for check-in.
              </div>
            ) : (
              <div className="space-y-3">
                {eligibleMembers.slice(0, 8).map((member) => (
                  <div
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#080b12] p-4"
                  >
                    <div>
                      <p className="font-medium">
                        {member.full_name}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {member.phone || "No phone number"} · Active member
                      </p>
                    </div>

                    <button
                      onClick={() => handleCheckIn(member)}
                      disabled={processing !== null}
                      className="flex items-center gap-2 rounded-lg bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-400 transition hover:bg-cyan-500/20 disabled:opacity-50"
                    >
                      {processing === member.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <LogIn size={16} />
                      )}
                      Check In
                    </button>
                  </div>
                ))}
              </div>
            )}

            {!loading && eligibleMembers.length > 8 && (
              <p className="mt-4 text-center text-xs text-gray-500">
                Showing 8 members. Refine your search to find others.
              </p>
            )}
          </div>
        </section>

        {/* Currently Present */}
        <section className="mb-7 overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">

          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="font-semibold">
              Currently Present
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Members who have not checked out yet.
            </p>
          </div>

          <div className="divide-y divide-white/5">
            {loading ? (
              <div className="py-8 text-center text-gray-500">
                Loading attendance...
              </div>
            ) : presentRecords.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-500">
                No members currently present.
              </div>
            ) : (
              presentRecords.map((record) => (
                <div
                  key={record.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <p className="font-medium">
                      {record.member?.full_name || "Unknown member"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Checked in at {formatTime(record.check_in_at)}
                    </p>
                  </div>

                  <button
                    onClick={() => handleCheckOut(record)}
                    disabled={processing !== null}
                    className="flex items-center gap-2 rounded-lg bg-blue-500/10 px-4 py-2 text-sm font-semibold text-blue-400 transition hover:bg-blue-500/20 disabled:opacity-50"
                  >
                    {processing === record.id ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <LogOut size={16} />
                    )}
                    Check Out
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Today's History */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">

          <div className="border-b border-white/10 px-5 py-4">
  <div className="flex flex-wrap items-center justify-between gap-3">
  <div>
    <h2 className="font-semibold">
      Attendance History
    </h2>
    <p className="mt-1 text-xs text-gray-500">
      Showing {filteredHistory.length} attendance records
    </p>
  </div>

  <button
    onClick={exportAttendanceCsv}
    disabled={filteredHistory.length === 0}
    className="flex items-center gap-2 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-4 py-2.5 text-sm font-semibold text-cyan-400 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-40"
  >
    <Download size={16} />
    Export CSV
  </button>
</div>

  <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#080b12] px-3 py-3">
      <Search size={17} className="text-gray-500" />
      <input
        type="text"
        placeholder="Search member..."
        value={historySearch}
        onChange={(e) => setHistorySearch(e.target.value)}
        className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-600"
      />
    </div>

    <select
      value={historyDateFilter}
      onChange={(e) => setHistoryDateFilter(e.target.value)}
      className="rounded-xl border border-white/10 bg-[#080b12] px-3 py-3 text-sm text-white outline-none"
    >
      <option value="today">Today</option>
      <option value="yesterday">Yesterday</option>
      <option value="7">Last 7 Days</option>
      <option value="30">Last 30 Days</option>
    </select>

    <select
      value={historyStatusFilter}
      onChange={(e) => setHistoryStatusFilter(e.target.value)}
      className="rounded-xl border border-white/10 bg-[#080b12] px-3 py-3 text-sm text-white outline-none"
    >
      <option value="all">All Statuses</option>
      <option value="present">Currently Present</option>
      <option value="checked_out">Checked Out</option>
    </select>
  </div>
</div>

          {loading ? (
            <div className="py-10 text-center text-gray-500">
              Loading history...
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-500">
              No attendance records match your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Member</th>
                    <th className="px-5 py-4">Check-in</th>
                    <th className="px-5 py-4">Check-out</th>
                    <th className="px-5 py-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {filteredHistory.map((record) => (
                    <tr key={record.id}>
                      <td className="px-5 py-4 font-medium">
                        {record.member?.full_name || "Unknown member"}
                      </td>

                      <td className="px-5 py-4 text-gray-400">
                        {formatTime(record.check_in_at)}
                      </td>

                      <td className="px-5 py-4 text-gray-400">
                        {record.check_out_at
                          ? formatTime(record.check_out_at)
                          : "—"}
                      </td>

                      <td className="px-5 py-4">
                        {record.check_out_at ? (
                          <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-400">
                            Checked Out
                          </span>
                        ) : (
                          <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
                            Present
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}