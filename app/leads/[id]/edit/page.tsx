"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Save,
  AlertCircle,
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
  converted_at: string | null;
  lost_reason: string | null;
  notes: string | null;
};

type TeamMember = {
  user_id: string;
  role: string;
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#0b111b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-blue-500";

const labelClass = "mb-2 block text-sm font-medium text-gray-300";

function toLocalDateTime(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 16);
}

function LeadEditContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const leadId = params.id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [role, setRole] = useState("");
  const [userId, setUserId] = useState("");
  const [gymId, setGymId] = useState("");
  const [team, setTeam] = useState<TeamMember[]>([]);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    source: "walk_in",
    interested_plan: "",
    status: "new",
    assigned_to: "",
    next_follow_up_at: "",
    lost_reason: "",
    notes: "",
  });

  const fetchLead = useCallback(async () => {
    if (!leadId) return;

    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      setUserId(user.id);

      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (gymError || !gymUser) {
        throw new Error("Unable to identify your gym account.");
      }

      if (!["owner", "admin", "staff"].includes(gymUser.role)) {
        throw new Error("You do not have permission to edit leads.");
      }

      setRole(gymUser.role);
      setGymId(gymUser.gym_id);

      const { data: lead, error: leadError } = await supabase
        .from("leads")
        .select("*")
        .eq("id", leadId)
        .eq("gym_id", gymUser.gym_id)
        .maybeSingle();

      if (leadError) throw leadError;
      if (!lead) throw new Error("Lead not found or access denied.");

      if (gymUser.role === "staff" && lead.assigned_to !== user.id) {
        throw new Error("You can only edit leads assigned to you.");
      }

      setForm({
        full_name: lead.full_name || "",
        email: lead.email || "",
        phone: lead.phone || "",
        source: lead.source || "walk_in",
        interested_plan: lead.interested_plan || "",
        status: lead.status || "new",
        assigned_to: lead.assigned_to || "",
        next_follow_up_at: toLocalDateTime(lead.next_follow_up_at),
        lost_reason: lead.lost_reason || "",
        notes: lead.notes || "",
      });

      if (gymUser.role !== "staff") {
        const { data: teamData, error: teamError } = await supabase
          .from("gym_users")
          .select("user_id, role")
          .eq("gym_id", gymUser.gym_id)
          .in("role", ["owner", "admin", "staff"]);

        if (teamError) throw teamError;

        setTeam((teamData || []) as TeamMember[]);
      }
    } catch (err) {
      console.error("Lead edit loading error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load lead."
      );
    } finally {
      setLoading(false);
    }
  }, [leadId, router]);

  useEffect(() => {
    fetchLead();
  }, [fetchLead]);

  const updateField = (field: string, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!form.full_name.trim()) {
      setError("Lead name is required.");
      return;
    }

    if (!form.phone.trim() && !form.email.trim()) {
      setError("Provide at least a phone number or email address.");
      return;
    }

    if (role === "staff" && form.assigned_to !== userId) {
      setError("Staff members cannot change lead assignment.");
      return;
    }

    if (
      role !== "staff" &&
      form.assigned_to &&
      !team.some((member) => member.user_id === form.assigned_to)
    ) {
      setError("Select a valid team member.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const { data: currentLead, error: currentError } = await supabase
        .from("leads")
        .select("converted_at")
        .eq("id", leadId)
        .eq("gym_id", gymId)
        .maybeSingle();

      if (currentError) throw currentError;
      if (!currentLead) throw new Error("Lead could not be found.");

      const convertedAt =
        form.status === "converted"
          ? currentLead.converted_at || new Date().toISOString()
          : currentLead.converted_at;

      const payload = {
        full_name: form.full_name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        source: form.source,
        interested_plan: form.interested_plan.trim() || null,
        status: form.status,
        assigned_to:
          role === "staff" ? userId : form.assigned_to || null,
        next_follow_up_at: form.next_follow_up_at
          ? new Date(form.next_follow_up_at).toISOString()
          : null,
        lost_reason:
          form.status === "lost"
            ? form.lost_reason.trim() || null
            : null,
        notes: form.notes.trim() || null,
        converted_at: convertedAt,
        updated_at: new Date().toISOString(),
      };

      const { error: updateError } = await supabase
        .from("leads")
        .update(payload)
        .eq("id", leadId)
        .eq("gym_id", gymId);

      if (updateError) throw updateError;

      router.push(`/leads/${leadId}`);
      router.refresh();
    } catch (err) {
      console.error("Lead update error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to update lead."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-gray-400">
        <Loader2 className="mr-3 h-6 w-6 animate-spin" />
        Loading lead...
      </div>
    );
  }

  if (error && !gymId) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <Link
          href="/leads"
          className="mb-5 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Leads
        </Link>

        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
          <AlertCircle className="mb-3 h-7 w-7 text-red-400" />
          <h2 className="font-semibold text-white">
            Unable to open lead
          </h2>
          <p className="mt-2 text-sm text-gray-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-8">
      <div>
        <Link
          href={`/leads/${leadId}`}
          className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Lead Details
        </Link>

        <h1 className="text-2xl font-bold text-white md:text-3xl">
          Edit Lead
        </h1>
        <p className="mt-1 text-sm text-gray-400">
          Update contact details, pipeline status and follow-up information.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="space-y-5 rounded-2xl border border-white/10 bg-[#111722] p-6">
          <h2 className="font-semibold text-white">Contact Information</h2>

          <div>
            <label className={labelClass}>Full Name *</label>
            <input
              className={inputClass}
              value={form.full_name}
              onChange={(e) => updateField("full_name", e.target.value)}
              placeholder="Enter full name"
              required
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Phone Number</label>
              <input
                className={inputClass}
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="Enter phone number"
              />
            </div>

            <div>
              <label className={labelClass}>Email Address</label>
              <input
                type="email"
                className={inputClass}
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="Enter email address"
              />
            </div>
          </div>
        </section>

        <section className="space-y-5 rounded-2xl border border-white/10 bg-[#111722] p-6">
          <h2 className="font-semibold text-white">Lead Information</h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Lead Source</label>
              <select
                className={inputClass}
                value={form.source}
                onChange={(e) => updateField("source", e.target.value)}
              >
                <option value="walk_in">Walk In</option>
                <option value="website">Website</option>
                <option value="referral">Referral</option>
                <option value="social_media">Social Media</option>
                <option value="phone_call">Phone Call</option>
                <option value="advertisement">Advertisement</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Interested Plan</label>
              <input
                className={inputClass}
                value={form.interested_plan}
                onChange={(e) =>
                  updateField("interested_plan", e.target.value)
                }
                placeholder="e.g. Monthly, Quarterly"
              />
            </div>

            <div>
              <label className={labelClass}>Pipeline Status</label>
              <select
                className={inputClass}
                value={form.status}
                onChange={(e) => updateField("status", e.target.value)}
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="follow_up">Follow Up</option>
                <option value="visit_scheduled">Visit Scheduled</option>
                <option value="trial">Trial</option>
                <option value="converted">Converted</option>
                <option value="lost">Lost</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Next Follow-up</label>
              <input
                type="datetime-local"
                className={inputClass}
                value={form.next_follow_up_at}
                onChange={(e) =>
                  updateField("next_follow_up_at", e.target.value)
                }
              />
            </div>
          </div>

          {form.status === "lost" && (
            <div>
              <label className={labelClass}>Reason for Lost</label>
              <textarea
                className={inputClass}
                rows={3}
                value={form.lost_reason}
                onChange={(e) =>
                  updateField("lost_reason", e.target.value)
                }
                placeholder="Why was this lead lost?"
              />
            </div>
          )}
        </section>

        <section className="space-y-5 rounded-2xl border border-white/10 bg-[#111722] p-6">
          <h2 className="font-semibold text-white">Assignment & Notes</h2>

          <div>
            <label className={labelClass}>Assigned Team Member</label>

            {role === "staff" ? (
              <div className={`${inputClass} text-gray-400`}>
                Assigned to you
              </div>
            ) : (
              <select
                className={inputClass}
                value={form.assigned_to}
                onChange={(e) =>
                  updateField("assigned_to", e.target.value)
                }
              >
                <option value="">Unassigned</option>
                {team.map((member) => (
                  <option key={member.user_id} value={member.user_id}>
                    {member.role.toUpperCase()} · {member.user_id.slice(0, 8)}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className={labelClass}>Internal Notes</label>
            <textarea
              className={inputClass}
              rows={5}
              value={form.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              placeholder="Add relevant information about this lead..."
            />
          </div>
        </section>

        <div className="flex flex-wrap justify-end gap-3">
          <Link
            href={`/leads/${leadId}`}
            className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-gray-300 hover:bg-white/5"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function LeadEditPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-gray-400">
          <Loader2 className="mr-3 h-6 w-6 animate-spin" />
          Loading...
        </div>
      }
    >
      <LeadEditContent />
    </Suspense>
  );
}