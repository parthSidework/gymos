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
  full_name: string;
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#0b111b] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500";

const labelClass = "mb-2 block text-sm font-medium text-gray-300";

function ActivityFormContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const leadId = params.id;

  const [lead, setLead] = useState<Lead | null>(null);
  const [gymId, setGymId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    activity_type: "call",
    subject: "",
    description: "",
    outcome: "",
    activity_at: "",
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
        throw new Error("You do not have permission to access CRM activities.");
      }

      const { data: leadData, error: leadError } = await supabase
        .from("leads")
        .select("id, full_name")
        .eq("id", leadId)
        .eq("gym_id", gymUser.gym_id)
        .maybeSingle();

      if (leadError) throw leadError;
      if (!leadData) throw new Error("Lead not found or access denied.");

      setGymId(gymUser.gym_id);
      setLead(leadData as Lead);
    } catch (err) {
      console.error("Activity form loading error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load activity form."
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

    if (!lead || !gymId) {
      setError("Lead information is unavailable.");
      return;
    }

    if (!form.subject.trim()) {
      setError("Activity subject is required.");
      return;
    }

    setSaving(true);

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

      const activityAt = form.activity_at
        ? new Date(form.activity_at)
        : new Date();

      if (Number.isNaN(activityAt.getTime())) {
        throw new Error("Please enter a valid activity date and time.");
      }

      const { error: insertError } = await supabase
        .from("lead_activities")
        .insert({
          gym_id: gymId,
          lead_id: lead.id,
          activity_type: form.activity_type,
          subject: form.subject.trim(),
          description: form.description.trim() || null,
          outcome: form.outcome || null,
          activity_at: activityAt.toISOString(),
          created_by: user.id,
        });

      if (insertError) throw insertError;

      router.push(`/leads/${lead.id}`);
      router.refresh();
    } catch (err) {
      console.error("Activity creation error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save activity. Check your permissions and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-gray-400">
        <Loader2 className="mr-3 h-6 w-6 animate-spin" />
        Loading...
      </div>
    );
  }

  if (error && !lead) {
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
            Unable to open activity form
          </h2>
          <p className="mt-2 text-sm text-gray-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
      <div>
        <Link
          href={`/leads/${leadId}`}
          className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Lead Details
        </Link>

        <h1 className="text-2xl font-bold text-white md:text-3xl">
          Log Activity
        </h1>

        <p className="mt-1 text-sm text-gray-400">
          Record an interaction with {lead?.full_name}.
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
          <h2 className="font-semibold text-white">Activity Information</h2>

          <div>
            <label className={labelClass}>Activity Type *</label>
            <select
              className={inputClass}
              value={form.activity_type}
              onChange={(e) => updateField("activity_type", e.target.value)}
            >
              <option value="call">Call</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="email">Email</option>
              <option value="visit">Visit</option>
              <option value="trial">Trial</option>
              <option value="meeting">Meeting</option>
              <option value="note">Note</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Subject *</label>
            <input
              className={inputClass}
              value={form.subject}
              onChange={(e) => updateField("subject", e.target.value)}
              placeholder="e.g. Discussed monthly membership"
              required
              maxLength={200}
            />
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              className={inputClass}
              rows={5}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Describe what happened during this interaction..."
            />
          </div>

          <div>
            <label className={labelClass}>Outcome</label>
            <select
              className={inputClass}
              value={form.outcome}
              onChange={(e) => updateField("outcome", e.target.value)}
            >
              <option value="">No outcome selected</option>
              <option value="connected">Connected</option>
              <option value="no_answer">No Answer</option>
              <option value="interested">Interested</option>
              <option value="not_interested">Not Interested</option>
              <option value="callback_requested">Callback Requested</option>
              <option value="visit_completed">Visit Completed</option>
              <option value="trial_completed">Trial Completed</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Activity Date & Time</label>
            <input
              type="datetime-local"
              className={inputClass}
              value={form.activity_at}
              onChange={(e) => updateField("activity_at", e.target.value)}
            />
            <p className="mt-2 text-xs text-gray-500">
              Leave empty to use the current date and time.
            </p>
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
            {saving ? "Saving..." : "Save Activity"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function NewLeadActivityPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-gray-400">
          <Loader2 className="mr-3 h-6 w-6 animate-spin" />
          Loading...
        </div>
      }
    >
      <ActivityFormContent />
    </Suspense>
  );
}