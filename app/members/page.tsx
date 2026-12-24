"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Search,
  Plus,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  History,
  Receipt,
  Archive,
  QrCode,
  Download,
  Printer,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { QRCodeCanvas } from "qrcode.react";

type Member = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  membership_plan: string | null;
  membership_start: string | null;
  membership_end: string | null;
  status: string;
  created_at: string;
    is_archived: boolean;
  archived_at: string | null;
};

function getLocalDateString(): string {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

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

function getEffectiveMemberStatus(member: Member): string {
  if (member.status === "frozen" || member.status === "inactive") {
    return member.status;
  }

  if (member.status === "expired") {
    return "expired";
  }

  if (
    member.status === "active" &&
    member.membership_end &&
    member.membership_end < getLocalDateString()
  ) {
    return "expired";
  }

  return member.status;
}

export default function MembersPage() {
  const router = useRouter();
  const [qrMember, setQrMember] = useState<Member | null>(null);
  const [qrToken, setQrToken] = useState("");
  const [qrLoading, setQrLoading] = useState(false);
  const [qrExpiresAt, setQrExpiresAt] = useState("");
  const [qrError, setQrError] = useState("");

  const qrCanvasRef = useRef<HTMLDivElement | null>(null);

  const [statusFilter, setStatusFilter] = useState("all");
const [planFilter, setPlanFilter] = useState("all");
const [sortBy, setSortBy] = useState("newest");
const [expiryFilter, setExpiryFilter] = useState(false);

  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [deleteMember, setDeleteMember] = useState<Member | null>(null);
const [deleting, setDeleting] = useState(false);
const [deleteError, setDeleteError] = useState("");
const [deleteSuccess, setDeleteSuccess] = useState("");

  useEffect(() => {
    fetchMembers();
  }, []);

  function downloadMemberQR() {
  if (!qrCanvasRef.current || !qrMember) return;

  const canvas = qrCanvasRef.current.querySelector("canvas");

  if (!canvas) {
    setQrError("QR code is not ready for download.");
    return;
  }

  const link = document.createElement("a");

  link.download = `GymOS-${qrMember.full_name.replace(/\s+/g, "-")}-QR.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

async function printMemberQR() {
  if (!qrCanvasRef.current || !qrMember) return;

  const canvas = qrCanvasRef.current.querySelector("canvas");

  if (!canvas) {
    setQrError("QR code is not ready for printing.");
    return;
  }

  const image = canvas.toDataURL("image/png");

  const printWindow = window.open("", "_blank", "width=600,height=800");

  if (!printWindow) {
    setQrError("Please allow pop-ups to print the QR card.");
    return;
  }

  try {
    const supabase = createClient();

    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      printWindow.close();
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

    const { data: gym, error: profileError } = await supabase
      .from("gyms")
      .select("name, email, phone, address")
      .eq("id", gymUser.gym_id)
      .single();

    if (profileError || !gym) {
      throw new Error("Unable to load gym profile.");
    }

    const escapeHTML = (value: string) =>
      value.replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char] || char);

    const expiry = qrExpiresAt
      ? new Date(qrExpiresAt).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })
      : "Not available";

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>GymOS Member Pass</title>
          <style>
            * { box-sizing: border-box; }

            body {
              font-family: Arial, sans-serif;
              background: #f3f4f6;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 95vh;
              margin: 0;
            }

            .card {
              width: 360px;
              padding: 28px;
              background: white;
              text-align: center;
              border: 1px solid #d1d5db;
              border-radius: 20px;
            }

            .gym-name {
              font-size: 21px;
              font-weight: 800;
              color: #111827;
            }

            .gym-details {
              font-size: 11px;
              color: #6b7280;
              line-height: 1.6;
              margin-top: 6px;
            }

            .divider {
              border-top: 1px solid #e5e7eb;
              margin: 18px 0;
            }

            .member-name {
              font-size: 22px;
              font-weight: 700;
              color: #111827;
            }

            .member-phone {
              color: #6b7280;
              font-size: 13px;
              margin-top: 6px;
            }

            img {
              width: 256px;
              height: 256px;
              margin: 20px auto;
            }

            .expiry {
              background: #ecfdf5;
              padding: 12px;
              border-radius: 10px;
              color: #047857;
              font-size: 13px;
            }

            .brand {
              margin-top: 22px;
              font-size: 11px;
              letter-spacing: 3px;
              font-weight: bold;
              color: #111827;
            }

            @media print {
              body {
                background: white;
                min-height: auto;
              }

              .card {
                border: 1px solid #111827;
              }
            }
          </style>
        </head>

        <body>
          <div class="card">

            <div class="gym-name">
              ${escapeHTML(gym.name || "Gym")}
            </div>

            <div class="gym-details">
              ${escapeHTML(gym.address || "")}<br>
              ${escapeHTML(gym.phone || "")}<br>
              ${escapeHTML(gym.email || "")}
            </div>

            <div class="divider"></div>

            <div class="member-name">
              ${escapeHTML(qrMember.full_name)}
            </div>

            <div class="member-phone">
              ${escapeHTML(qrMember.phone || "Gym Member")}
            </div>

            <img src="${image}" alt="Member QR Code">

            <div class="expiry">
              QR Valid Until: <strong>${expiry}</strong>
            </div>

            <div class="brand">GYMOS MEMBER PASS</div>

            <p>Present this QR code at the gym entrance.</p>

          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();

  } catch (err) {
    printWindow.close();

    setQrError(
      err instanceof Error
        ? err.message
        : "Unable to print member QR card."
    );
  }
}

  async function generateMemberQR(member: Member) {
  setQrLoading(true);
  setQrError("");
  setQrToken("");
  setQrMember(null);

  try {
    const supabase = createClient();

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      router.replace("/login");
      return;
    }

    const { data, error } = await supabase.rpc(
      "generate_member_qr_token",
      {
        p_member_id: member.id,
      }
    );

    if (error) {
      throw new Error(error.message);
    }

    if (typeof data !== "string" || data.length < 32) {
      throw new Error("Invalid QR token returned by the server.");
    }

    const { data: tokenData, error: expiryError } = await supabase
  .from("member_qr_tokens")
  .select("expires_at")
  .eq("member_id", member.id)
  .eq("is_active", true)
  .single();

if (expiryError || !tokenData?.expires_at) {
  throw new Error("QR generated, but expiry information could not be loaded.");
}

setQrToken(data);
setQrMember(member);
setQrExpiresAt(tokenData.expires_at);

  } catch (err) {
    setQrError(
      err instanceof Error
        ? err.message
        : "Unable to generate member QR code."
    );
  } finally {
    setQrLoading(false);
  }
}

  async function handleDeleteMember() {
  if (!deleteMember) return;

  setDeleting(true);
  setDeleteError("");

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
      throw new Error("You don't have permission to archive members.");
    }

    const { data, error } = await supabase
      .from("members")
      .update({
        is_archived: true,
        archived_at: new Date().toISOString(),
      })
      .eq("id", deleteMember.id)
      .eq("gym_id", gymUser.gym_id)
      .eq("is_archived", false)
      .select("id")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error("Member could not be archived.");
    }

    setMembers((previous) =>
      previous.filter((member) => member.id !== deleteMember.id)
    );

    setDeleteMember(null);
    setDeleteSuccess("Member archived successfully!");

    setTimeout(() => {
      setDeleteSuccess("");
    }, 3000);

  } catch (err) {
    setDeleteError(
      err instanceof Error
        ? err.message
        : "Unable to archive member."
    );
  } finally {
    setDeleting(false);
  }
}
  async function fetchMembers() {
    setLoading(true);
    setError("");

    const supabase = createClient();

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      router.replace("/login");
      return;
    }

    const { data, error: membersError } = await supabase
  .from("members")
  .select("*")
  .eq("is_archived", false)
  .order("created_at", { ascending: false });

    if (membersError) {
      setError(membersError.message);
      setLoading(false);
      return;
    }

    setMembers((data || []) as Member[]);
    setLoading(false);
  }

  const filteredMembers = members
  .filter((member) => {
    const searchTerm = search.toLowerCase();

    const matchesSearch =
      member.full_name.toLowerCase().includes(searchTerm) ||
      member.email?.toLowerCase().includes(searchTerm) ||
      member.phone?.includes(searchTerm);

    const effectiveStatus = getEffectiveMemberStatus(member);

    const matchesStatus =
    statusFilter === "all" || effectiveStatus === statusFilter;

    const matchesPlan =
      planFilter === "all" ||
      member.membership_plan === planFilter;

    let matchesExpiry = true;

if (expiryFilter) {
  if (!member.membership_end) {
    matchesExpiry = false;
  } else {
    const daysRemaining = getCalendarDayDifference(
      getLocalDateString(),
      member.membership_end
    );

    matchesExpiry =
      daysRemaining >= 0 && daysRemaining <= 7;
  }
}

    return (
      matchesSearch &&
      matchesStatus &&
      matchesPlan &&
      matchesExpiry
    );
  })
  .sort((a, b) => {
    if (sortBy === "newest") {
      return (
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
      );
    }

    if (sortBy === "oldest") {
      return (
        new Date(a.created_at).getTime() -
        new Date(b.created_at).getTime()
      );
    }

    if (sortBy === "alphabetical") {
      return a.full_name.localeCompare(b.full_name);
    }

    return 0;
  });

  const activeMembers = members.filter(
  (member) => getEffectiveMemberStatus(member) === "active"
).length;

const expiredMembers = members.filter(
  (member) => getEffectiveMemberStatus(member) === "expired"
).length;

  return (
  <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">

    {/* Delete Success Notification */}
    {deleteSuccess && (
      <div className="fixed right-5 top-5 z-[60] rounded-xl border border-green-500/20 bg-green-500/10 px-5 py-3 text-sm text-green-400 shadow-xl">
        {deleteSuccess}
      </div>
    )}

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
                <Users size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-bold md:text-3xl">
                  Members
                </h1>
                <p className="text-sm text-gray-400">
                  Manage your gym members
                </p>
              </div>
            </div>
          </div>
<button
  onClick={() => router.push("/members/archived")}
  className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:border-cyan-500/30 hover:text-cyan-400"
>
  <Archive size={17} />
  Archived Members
</button>
          <button
  onClick={() => router.push("/members/new")}
  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-500"
>
  <Plus size={18} />
  Add Member
</button>
          
        </div>

        {/* Statistics */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <p className="text-sm text-gray-400">Total Members</p>
            <h2 className="mt-2 text-3xl font-bold">{members.length}</h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <p className="text-sm text-gray-400">Active Members</p>
            <h2 className="mt-2 text-3xl font-bold text-green-400">
              {activeMembers}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <p className="text-sm text-gray-400">Expired Members</p>
            <h2 className="mt-2 text-3xl font-bold text-red-400">
              {expiredMembers}
            </h2>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-white/10 bg-[#111722] px-4 py-3">
          <Search size={19} className="text-gray-500" />

          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
          />
        </div>

        {/* Advanced Filters */}
<div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

  {/* Status Filter */}
  <select
    value={statusFilter}
    onChange={(e) => setStatusFilter(e.target.value)}
    className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
  >
    <option value="all">All Statuses</option>
    <option value="active">Active</option>
    <option value="expired">Expired</option>
    <option value="inactive">Inactive</option>
    <option value="frozen">Frozen</option>
  </select>

  {/* Membership Filter */}
  <select
    value={planFilter}
    onChange={(e) => setPlanFilter(e.target.value)}
    className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
  >
    <option value="all">All Plans</option>
    <option value="Monthly">Monthly</option>
    <option value="Quarterly">Quarterly</option>
    <option value="Half-Yearly">Half-Yearly</option>
    <option value="Yearly">Yearly</option>
    <option value="Custom">Custom</option>
  </select>

  {/* Sorting */}
  <select
    value={sortBy}
    onChange={(e) => setSortBy(e.target.value)}
    className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
  >
    <option value="newest">Newest First</option>
    <option value="oldest">Oldest First</option>
    <option value="alphabetical">Alphabetical</option>
  </select>

  {/* Expiry Filter */}
  <button
    onClick={() => setExpiryFilter(!expiryFilter)}
    className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
      expiryFilter
        ? "border-blue-500 bg-blue-500/10 text-blue-400"
        : "border-white/10 bg-[#111722] text-gray-400 hover:text-white"
    }`}
  >
    {expiryFilter
      ? "✓ Expiring in 7 Days"
      : "Show Expiring in 7 Days"}
  </button>

</div>
             
<div className="mb-5 flex flex-wrap items-center justify-between gap-3">

  <p className="text-sm text-gray-400">
    Showing{" "}
    <span className="font-semibold text-white">
      {filteredMembers.length}
    </span>{" "}
    of {members.length} members
  </p>

  <button
    onClick={() => {
      setSearch("");
      setStatusFilter("all");
      setPlanFilter("all");
      setSortBy("newest");
      setExpiryFilter(false);
    }}
    className="text-sm text-blue-400 transition hover:text-blue-300"
  >
    Reset Filters
  </button>

</div>

        {/* Members Table */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">

          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="font-semibold">Member Directory</h2>
            <p className="mt-1 text-xs text-gray-500">
              {filteredMembers.length} members found
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-gray-400">
              <Loader2 className="animate-spin" size={22} />
              Loading members...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center py-16 text-center">
              <AlertCircle size={30} className="mb-3 text-red-400" />
              <p className="font-medium text-red-400">
                Unable to load members
              </p>
              <p className="mt-2 max-w-lg px-4 text-sm text-gray-500">
                {error}
              </p>
              <button
                onClick={fetchMembers}
                className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm"
              >
                Try Again
              </button>
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="py-20 text-center">
              <Users size={38} className="mx-auto mb-4 text-gray-600" />

              <h3 className="font-semibold">
                {search ? "No matching members" : "No members yet"}
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                {search
                  ? "Try searching with another name or phone number."
                  : "Your registered gym members will appear here."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.02] text-gray-400">
                  <tr>
                    <th className="px-5 py-4">Member</th>
                    <th className="px-5 py-4">Phone</th>
                    <th className="px-5 py-4">Plan</th>
                    <th className="px-5 py-4">Expiry Date</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredMembers.map((member) => (
                    <tr
                      key={member.id}
                      className="border-b border-white/5 transition hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium">
                          {member.full_name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {member.email || "No email"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {member.phone || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {member.membership_plan || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {member.membership_end
                          ? new Date(
                              member.membership_end
                            ).toLocaleDateString("en-IN")
                          : "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            getEffectiveMemberStatus(member) === "active"
                              ? "bg-green-500/10 text-green-400"
                              : getEffectiveMemberStatus(member) === "expired"
                              ? "bg-red-500/10 text-red-400"
                              : "bg-gray-500/10 text-gray-400"
                          }`}
                        >
                          {getEffectiveMemberStatus(member)}
                        </span>
                      </td>

<td className="px-5 py-4">
  <div className="flex items-center gap-2">

<button
  onClick={() =>
    router.push(`/members/${member.id}/renew`)
  }
  className="flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-400 transition hover:bg-cyan-500/20"
>
  <RefreshCw size={14} />
  Renew
</button>

<button
  onClick={() =>
    router.push(`/members/${member.id}/history`)
  }
  className="flex items-center gap-2 rounded-lg border border-purple-500/20 bg-purple-500/10 px-3 py-2 text-xs font-medium text-purple-400 transition hover:bg-purple-500/20"
>
  <History size={14} />
  History
</button>

<button
  onClick={() => router.push(`/members/${member.id}/payments`)}
  className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/30 px-3 py-2 text-sm text-cyan-400 transition hover:bg-cyan-500/10"
>
  <Receipt size={16} />
  Payments
</button>

<button
  onClick={() => generateMemberQR(member)}
  disabled={qrLoading}
  className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20 disabled:opacity-50"
>
  {qrLoading ? (
    <Loader2 size={14} className="animate-spin" />
  ) : (
    <QrCode size={14} />
  )}
  QR Code
</button>

    <button
      onClick={() =>
        router.push(`/members/${member.id}/edit?id=${member.id}`)
      }
      className="flex items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-400 transition hover:bg-blue-500/20"
    >
      <Pencil size={14} />
      Edit
    </button>

    <button
      onClick={() => {
        setDeleteError("");
        setDeleteMember(member);
      }}
      className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/20"
    >
      <Trash2 size={14} />
      Archive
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

      {/* Member QR Code Modal */}
{qrMember && qrToken && (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
    <div className="w-full max-w-md rounded-2xl border border-cyan-500/20 bg-[#111722] p-6 shadow-2xl">

      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
            <QrCode size={22} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-white">
              Member QR Code
            </h2>
            <p className="text-xs text-gray-500">
              Personal attendance pass
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setQrMember(null);
            setQrToken("");
            setQrExpiresAt("");
            setQrError("");
          }}
          className="text-gray-500 transition hover:text-white"
        >
          <X size={20} />
        </button>
      </div>

      <div className="rounded-xl border border-white/10 bg-white p-6 text-center">
        <div ref={qrCanvasRef}>
          <QRCodeCanvas
            value={qrToken}
            size={256}
            level="H"
            includeMargin
          />
        </div>

        <h3 className="mt-4 text-lg font-bold text-gray-900">
          {qrMember.full_name}
        </h3>

        <p className="mt-1 text-sm text-gray-500">
          {qrMember.phone || "Gym Member"}
        </p>

        <p className="mt-3 text-xs font-medium uppercase tracking-widest text-gray-400">
          GymOS Member Pass
        </p>
        <div className="mt-4 border-t border-gray-200 pt-3">
  <p className="text-xs text-gray-500">
    QR Code Valid Until
  </p>

  <p className="mt-1 text-sm font-bold text-emerald-600">
    {qrExpiresAt
      ? new Date(qrExpiresAt).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })
      : "Not available"}
  </p>

  <p className="mt-1 text-xs text-gray-400">
    Valid for 90 days from generation
  </p>
</div>
      </div>

      <div className="mt-5 rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3">
        <p className="text-xs leading-5 text-cyan-300">
          This QR code is linked securely to this member's account.
          Keep it private and present it at the gym entrance for attendance.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">

  <button
    onClick={downloadMemberQR}
    className="flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-black transition hover:bg-cyan-400"
  >
    <Download size={16} />
    Download PNG
  </button>

  <button
    onClick={printMemberQR}
    className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:bg-white/5"
  >
    <Printer size={16} />
    Print Card
  </button>

</div>

<button
  onClick={() => {
    setQrMember(null);
    setQrToken("");
    setQrExpiresAt("");
    setQrError("");
  }}
  className="mt-3 w-full rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-gray-300 transition hover:bg-white/5"
>
  Close
</button>

    </div>
  </div>
)}
      {/* Delete Confirmation Dialog */}
{deleteMember && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">

    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111722] p-6 shadow-2xl">

      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-red-500/10 p-3 text-red-400">
            <Trash2 size={22} />
          </div>

          <h2 className="text-lg font-bold">
            Archive Member
          </h2>
        </div>

        <button
          onClick={() => setDeleteMember(null)}
          disabled={deleting}
          className="text-gray-500 hover:text-white"
        >
          <X size={20} />
        </button>
      </div>

      <p className="text-sm leading-6 text-gray-400">
  Are you sure you want to archive{" "}
  <span className="font-semibold text-white">
    {deleteMember.full_name}
  </span>
  ? Their membership and payment history will be preserved.
</p>

      {deleteError && (
        <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          {deleteError}
        </div>
      )}

      <div className="mt-7 flex justify-end gap-3">

        <button
          onClick={() => setDeleteMember(null)}
          disabled={deleting}
          className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5"
        >
          Cancel
        </button>

        <button
          onClick={handleDeleteMember}
          disabled={deleting}
          className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
        >
          {deleting ? (
  <>
    <Loader2 size={16} className="animate-spin" />
    Archiving...
  </>
) : (
  <>
    <Trash2 size={16} />
    Archive Member
  </>
)}
        </button>

      </div>
    </div>
  </div>
)}
    </main>
  );
}