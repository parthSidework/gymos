"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  QrCode,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  RefreshCw,
  AlertCircle,
  Loader2,
  ArrowLeft,
  CalendarDays,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { createClient } from "@/lib/supabase/client";

type QRRecord = {
  id: string;
  gym_id: string;
  member_id: string;
  is_active: boolean;
  created_at: string;
  revoked_at: string | null;
  expires_at: string;
};

type Member = {
  id: string;
  full_name: string;
  phone: string | null;
  is_archived: boolean;
};

type QRStatus = "active" | "expired" | "revoked";

type ManagedQR = QRRecord & {
  member: Member | null;
  status: QRStatus;
};

export default function QRManagementPage() {
  const router = useRouter();

  const [records, setRecords] = useState<ManagedQR[]>([]);
  const [gymId, setGymId] = useState("");
  const [canManageQR, setCanManageQR] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [regenerating, setRegenerating] = useState<string | null>(null);
  const [generatedQR, setGeneratedQR] = useState<{
  token: string;
  memberName: string;
  phone: string | null;
  expiresAt: string;
} | null>(null);

  const fetchQRRecords = useCallback(async () => {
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
        throw new Error("Unable to find your gym account.");
      }

      const currentGymId = gymUser.gym_id;
      setGymId(currentGymId);
      setCanManageQR(
      gymUser.role === "owner" || gymUser.role === "admin"
    );

      const [qrResult, memberResult] = await Promise.all([
        supabase
          .from("member_qr_tokens")
          .select(
            "id,gym_id,member_id,is_active,created_at,revoked_at,expires_at"
          )
          .eq("gym_id", currentGymId)
          .order("created_at", { ascending: false }),

        supabase
          .from("members")
          .select("id,full_name,phone,is_archived")
          .eq("gym_id", currentGymId),
      ]);

      if (qrResult.error) throw qrResult.error;
      if (memberResult.error) throw memberResult.error;

      const memberMap = new Map<string, Member>(
        (memberResult.data || []).map((member) => [member.id, member])
      );

      const now = Date.now();

      const mappedRecords: ManagedQR[] = (qrResult.data || []).map(
        (record) => {
          const status: QRStatus = !record.is_active
            ? "revoked"
            : new Date(record.expires_at).getTime() <= now
              ? "expired"
              : "active";

          return {
            ...record,
            member: memberMap.get(record.member_id) || null,
            status,
          };
        }
      );

      setRecords(mappedRecords);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load QR management data."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchQRRecords();
  }, [fetchQRRecords]);

  const stats = useMemo(() => {
    const active = records.filter((r) => r.status === "active").length;
    const expired = records.filter((r) => r.status === "expired").length;
    const revoked = records.filter((r) => r.status === "revoked").length;

    return {
      total: records.length,
      active,
      expired,
      revoked,
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesStatus =
        statusFilter === "all" || record.status === statusFilter;

      const memberName = record.member?.full_name?.toLowerCase() || "";
      const phone = record.member?.phone || "";
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        memberName.includes(searchTerm) || phone.includes(searchTerm);

      return matchesStatus && matchesSearch;
    });
  }, [records, statusFilter, search]);

  const expiringRecords = records.filter((record) => {
    if (record.status !== "active") return false;

    const remaining =
      new Date(record.expires_at).getTime() - Date.now();

    return remaining > 0 && remaining <= 7 * 24 * 60 * 60 * 1000;
  });

  async function regenerateQR(memberId: string) {
  setRegenerating(memberId);
  setError("");
  setSuccess("");
  setGeneratedQR(null);

  try {
    const supabase = createClient();

    const { data, error: rpcError } = await supabase.rpc(
      "generate_member_qr_token",
      { p_member_id: memberId }
    );

    if (rpcError) throw rpcError;

    if (typeof data !== "string" || data.length < 32) {
      throw new Error("QR regeneration returned an invalid token.");
    }

    const { data: qrRecord, error: qrError } = await supabase
      .from("member_qr_tokens")
      .select("expires_at")
      .eq("member_id", memberId)
      .eq("is_active", true)
      .single();

    if (qrError) throw qrError;

    const member = records.find(
      (record) => record.member_id === memberId
    )?.member;

    if (!member) {
      throw new Error("Member details could not be found.");
    }

    setGeneratedQR({
      token: data,
      memberName: member.full_name,
      phone: member.phone,
      expiresAt: qrRecord.expires_at,
    });

    setSuccess("New QR code generated successfully.");
    await fetchQRRecords();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to regenerate QR code."
    );
  } finally {
    setRegenerating(null);
  }
}

function downloadGeneratedQR() {
  const canvas = document.getElementById(
    "generated-member-qr"
  ) as HTMLCanvasElement | null;

  if (!canvas || !generatedQR) return;

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `${generatedQR.memberName.replace(/\s+/g, "-")}-GymOS-QR.png`;
  link.click();
}

  function statusBadge(status: QRStatus) {
    const styles = {
      active: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      expired: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      revoked: "bg-red-500/10 text-red-400 border-red-500/20",
    };

    return (
      <span
        className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${styles[status]}`}
      >
        {status}
      </span>
    );
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const statCards = [
    {
      title: "Total QR Records",
      value: stats.total,
      icon: QrCode,
      color: "text-blue-400",
      background: "bg-blue-500/10",
    },
    {
      title: "Active QR Codes",
      value: stats.active,
      icon: CheckCircle2,
      color: "text-emerald-400",
      background: "bg-emerald-500/10",
    },
    {
      title: "Expired QR Codes",
      value: stats.expired,
      icon: Clock,
      color: "text-amber-400",
      background: "bg-amber-500/10",
    },
    {
      title: "Revoked QR Codes",
      value: stats.revoked,
      icon: XCircle,
      color: "text-red-400",
      background: "bg-red-500/10",
    },
  ];

  return (
    <main className="min-h-screen bg-[#090B10] px-4 py-6 text-white md:px-8 md:py-8">
      <div className="mx-auto max-w-7xl">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </button>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-blue-400">
              <QrCode size={20} />
              <span className="text-xs font-bold uppercase tracking-[0.2em]">
                GymOS Management
              </span>
            </div>

            <h1 className="text-3xl font-bold md:text-4xl">
              QR Management
              <span className="text-blue-500">.</span>
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Monitor, manage and regenerate member QR passes.
            </p>
          </div>

          <button
            onClick={fetchQRRecords}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#151922] px-4 py-3 text-sm font-medium transition hover:border-blue-500/40 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh Data
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="rounded-2xl border border-white/10 bg-[#151922] p-5 transition hover:border-blue-500/30"
              >
                <div className="flex items-center justify-between">
                  <div className={`rounded-xl p-3 ${stat.background} ${stat.color}`}>
                    <Icon size={22} />
                  </div>
                  <span className="text-xs text-gray-500">QR SYSTEM</span>
                </div>

                <p className="mt-5 text-sm text-gray-400">{stat.title}</p>
                <h2 className="mt-2 text-3xl font-bold">
                  {loading ? "—" : stat.value}
                </h2>
              </div>
            );
          })}
        </div>

        <div className="mb-6 rounded-2xl border border-amber-500/20 bg-gradient-to-r from-amber-950/30 to-[#151922] p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400">
              <Clock size={21} />
            </div>

            <div>
              <h3 className="font-semibold">QR Expiry Alerts</h3>
              <p className="mt-1 text-sm text-gray-400">
                {loading
                  ? "Checking QR expiry dates..."
                  : expiringRecords.length === 0
                    ? "No active QR codes are expiring in the next 7 days."
                    : `${expiringRecords.length} QR code(s) will expire within the next 7 days.`}
              </p>
            </div>
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#151922]">
          <div className="border-b border-white/10 p-5 md:p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-lg font-bold">QR Code Directory</h2>
                <p className="mt-1 text-sm text-gray-500">
                  View QR history and manage member passes.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-3 py-2.5">
                  <Search size={17} className="text-gray-500" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search member..."
                    className="w-full bg-transparent text-sm outline-none placeholder:text-gray-500 sm:w-48"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#111722] px-3 py-2.5 text-sm text-white outline-none"
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="revoked">Revoked</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 p-16 text-gray-400">
              <Loader2 size={20} className="animate-spin" />
              Loading QR records...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-16 text-center">
              <QrCode size={38} className="mx-auto text-gray-600" />
              <h3 className="mt-4 font-semibold">No QR records found</h3>
              <p className="mt-2 text-sm text-gray-500">
                QR records will appear here after generating member passes.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="border-b border-white/10 bg-[#111722] text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Member</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Generated</th>
                    <th className="px-5 py-4">Expires</th>
                    <th className="px-5 py-4">Revoked</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {filteredRecords.map((record) => (
                    <tr
                      key={record.id}
                      className="transition hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium">
                          {record.member?.full_name || "Unknown member"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {record.member?.phone || "No phone number"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {statusBadge(record.status)}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-400">
                        {formatDate(record.created_at)}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-400">
                        {formatDate(record.expires_at)}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-400">
                        {record.revoked_at
                          ? formatDate(record.revoked_at)
                          : "—"}
                      </td>

                      <td className="px-5 py-4">
                        {record.member?.is_archived ? (
  <span className="text-xs text-gray-600">
    Archived
  </span>
) : records.find(
    (item) => item.member_id === record.member_id
  )?.id !== record.id ? (
  <span className="text-xs text-gray-600">
    Historical
  </span>
) : canManageQR ? (
  <button
    onClick={() => regenerateQR(record.member_id)}
    disabled={regenerating === record.member_id}
    className="flex items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-400 transition hover:bg-blue-500/20 disabled:opacity-50"
  >
    {regenerating === record.member_id ? (
      <Loader2 size={14} className="animate-spin" />
    ) : (
      <RefreshCw size={14} />
    )}
    Regenerate
  </button>
) : (
  <span className="text-xs text-gray-500">
    View only
  </span>
)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-white/10 px-5 py-4 text-xs text-gray-500">
            Showing {filteredRecords.length} of {records.length} QR records
          </div>
        </section>

        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-gray-500">
          <Users size={15} />
          Gym ID: {gymId ? `${gymId.slice(0, 8)}...` : "Loading"}
          <span className="mx-2 text-gray-700">|</span>
          <CalendarDays size={15} />
          QR validity: 90 days
        </div>
                {generatedQR && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111722] p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    New Member QR Pass
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    QR code generated successfully.
                  </p>
                </div>

                <button
                  onClick={() => setGeneratedQR(null)}
                  className="rounded-lg border border-white/10 px-3 py-2 text-gray-400 hover:bg-white/5"
                >
                  ✕
                </button>
              </div>

              <div className="mt-6 rounded-xl bg-white p-5 text-center">
                <QRCodeCanvas
                  id="generated-member-qr"
                  value={generatedQR.token}
                  size={220}
                  level="H"
                  includeMargin
                />
              </div>

              <div className="mt-5 text-center">
                <h3 className="text-lg font-semibold">
                  {generatedQR.memberName}
                </h3>

                <p className="mt-1 text-sm text-gray-400">
                  {generatedQR.phone || "No phone number"}
                </p>

                <p className="mt-3 text-xs text-gray-500">
                  Valid until{" "}
                  {formatDate(generatedQR.expiresAt)}
                </p>
              </div>

              <button
                onClick={downloadGeneratedQR}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                <QrCode size={17} />
                Download QR Code
              </button>

              <button
                onClick={() => setGeneratedQR(null)}
                className="mt-3 w-full rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-gray-300 hover:bg-white/5"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}