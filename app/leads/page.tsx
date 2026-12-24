"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  Users,
  UserPlus,
  CalendarDays,
  TrendingUp,
  Loader2,
  AlertCircle,
  RefreshCw,
  Phone,
  Mail,
  Clock,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Lead = {
  id: string;
  gym_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  source: string;
  interested_plan: string | null;
  status: string;
  assigned_to: string | null;
  next_follow_up_at: string | null;
  last_contacted_at: string | null;
  converted_at: string | null;
  lost_reason: string | null;
  notes: string | null;
  created_at: string;
};

const statuses = [
  "new",
  "contacted",
  "follow_up",
  "visit_scheduled",
  "trial",
  "converted",
  "lost",
];

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyle(status: string) {
  const styles: Record<string, string> = {
    new: "border-blue-500/20 bg-blue-500/10 text-blue-400",
    contacted: "border-cyan-500/20 bg-cyan-500/10 text-cyan-400",
    follow_up: "border-yellow-500/20 bg-yellow-500/10 text-yellow-400",
    visit_scheduled: "border-purple-500/20 bg-purple-500/10 text-purple-400",
    trial: "border-orange-500/20 bg-orange-500/10 text-orange-400",
    converted: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    lost: "border-red-500/20 bg-red-500/10 text-red-400",
  };

  return styles[status] || "border-white/10 bg-white/5 text-gray-400";
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function LeadsPageContent() {
  const router = useRouter();
  const supabase = createClient();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [followUpFilter, setFollowUpFilter] = useState("all");

  useEffect(() => {
    fetchLeads();
  }, []);

  async function fetchLeads() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (gymError || !gymUser) {
        throw new Error("Unable to verify your gym access.");
      }

      if (!["owner", "admin", "staff"].includes(gymUser.role)) {
        throw new Error("You do not have permission to view leads.");
      }

      const { data, error: leadsError } = await supabase
        .from("leads")
        .select("*")
        .eq("gym_id", gymUser.gym_id)
        .order("created_at", { ascending: false });

      if (leadsError) {
        throw leadsError;
      }

      setLeads(data || []);
    } catch (err: any) {
      setError(err.message || "Unable to load leads.");
    } finally {
      setLoading(false);
    }
  }

  const filteredLeads = useMemo(() => {
    const query = search.toLowerCase().trim();

    return leads.filter((lead) => {
      const matchesSearch =
        !query ||
        lead.full_name.toLowerCase().includes(query) ||
        (lead.email || "").toLowerCase().includes(query) ||
        (lead.phone || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || lead.status === statusFilter;

      let matchesFollowUp = true;

      if (followUpFilter === "pending") {
        matchesFollowUp =
          !!lead.next_follow_up_at &&
          new Date(lead.next_follow_up_at) <= new Date() &&
          !["converted", "lost"].includes(lead.status);
      }

      if (followUpFilter === "upcoming") {
        matchesFollowUp =
          !!lead.next_follow_up_at &&
          new Date(lead.next_follow_up_at) > new Date() &&
          !["converted", "lost"].includes(lead.status);
      }

      if (followUpFilter === "none") {
        matchesFollowUp =
          !lead.next_follow_up_at &&
          !["converted", "lost"].includes(lead.status);
      }

      return matchesSearch && matchesStatus && matchesFollowUp;
    });
  }, [leads, search, statusFilter, followUpFilter]);

  const totalLeads = leads.length;

  const activeLeads = leads.filter(
    (lead) => !["converted", "lost"].includes(lead.status)
  ).length;

  const convertedLeads = leads.filter(
    (lead) => lead.status === "converted"
  ).length;

  const pendingFollowUps = leads.filter(
    (lead) =>
      lead.next_follow_up_at &&
      new Date(lead.next_follow_up_at) <= new Date() &&
      !["converted", "lost"].includes(lead.status)
  ).length;

  const conversionRate =
    totalLeads > 0
      ? Math.round((convertedLeads / totalLeads) * 100)
      : 0;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080b12]">
        <Loader2 className="animate-spin text-blue-400" size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080b12] p-4 text-white sm:p-8">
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
            <p className="mb-2 text-sm font-semibold tracking-wider text-blue-400">
              CUSTOMER RELATIONSHIP MANAGEMENT
            </p>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Leads & CRM
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Track enquiries, manage follow-ups and convert prospects into members.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={fetchLeads}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm text-gray-300 transition hover:bg-white/5"
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <button
              onClick={() => router.push("/leads/new")}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-500"
            >
              <Plus size={18} />
              Add Lead
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[
            {
              label: "Total Leads",
              value: totalLeads,
              icon: Users,
              color: "text-blue-400",
            },
            {
              label: "Active Pipeline",
              value: activeLeads,
              icon: TrendingUp,
              color: "text-cyan-400",
            },
            {
              label: "Converted",
              value: convertedLeads,
              icon: UserPlus,
              color: "text-emerald-400",
            },
            {
              label: "Pending Follow-ups",
              value: pendingFollowUps,
              icon: Clock,
              color: "text-yellow-400",
            },
            {
              label: "Conversion Rate",
              value: `${conversionRate}%`,
              icon: TrendingUp,
              color: "text-purple-400",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-[#111722] p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">{item.label}</p>
                  <Icon size={19} className={item.color} />
                </div>

                <p className="mt-4 text-3xl font-bold">{item.value}</p>
              </div>
            );
          })}
        </div>

        <div className="mb-5 flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email or phone..."
              className="w-full rounded-xl border border-white/10 bg-[#111722] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>

            {statuses.map((status) => (
              <option key={status} value={status}>
                {formatStatus(status)}
              </option>
            ))}
          </select>

          <select
            value={followUpFilter}
            onChange={(e) => setFollowUpFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Follow-ups</option>
            <option value="pending">Overdue / Due</option>
            <option value="upcoming">Upcoming</option>
            <option value="none">No Follow-up Set</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">
          <div className="flex items-center justify-between border-b border-white/10 p-5">
            <div>
              <h2 className="font-semibold">Lead Directory</h2>
              <p className="mt-1 text-xs text-gray-500">
                {filteredLeads.length} leads displayed
              </p>
            </div>

            <Users size={20} className="text-blue-400" />
          </div>

          {filteredLeads.length === 0 ? (
            <div className="p-12 text-center">
              <UserPlus
                size={38}
                className="mx-auto mb-4 text-gray-600"
              />

              <h3 className="font-semibold text-gray-300">
                No leads found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Add your first lead or adjust your search filters.
              </p>

              {leads.length === 0 && (
                <button
                  onClick={() => router.push("/leads/new")}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500"
                >
                  <Plus size={17} />
                  Add Your First Lead
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/[0.03] text-gray-400">
                  <tr>
                    <th className="px-5 py-4 font-medium">Lead</th>
                    <th className="px-5 py-4 font-medium">Source</th>
                    <th className="px-5 py-4 font-medium">Interested Plan</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Follow-up</th>
                    <th className="px-5 py-4 font-medium">Created</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {filteredLeads.map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => router.push(`/leads/${lead.id}`)}
                      className="cursor-pointer transition hover:bg-white/[0.03]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">
                          {lead.full_name}
                        </p>

                        <div className="mt-2 flex flex-col gap-1 text-xs text-gray-500">
                          {lead.phone && (
                            <span className="flex items-center gap-2">
                              <Phone size={12} />
                              {lead.phone}
                            </span>
                          )}

                          {lead.email && (
                            <span className="flex items-center gap-2">
                              <Mail size={12} />
                              {lead.email}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {formatStatus(lead.source)}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {lead.interested_plan || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-medium ${getStatusStyle(
                            lead.status
                          )}`}
                        >
                          {formatStatus(lead.status)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="flex items-center gap-2 text-gray-300">
                          <CalendarDays size={14} className="text-gray-500" />
                          {formatDate(lead.next_follow_up_at)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-gray-400">
                        {formatDate(lead.created_at)}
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

export default function LeadsPage() {
  return <LeadsPageContent />;
}