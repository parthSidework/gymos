"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  Calendar,
  Clock,
  MessageSquare,
  FileText,
  Loader2,
  AlertCircle,
  TrendingUp,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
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
  converted_member_id: string | null;
  lost_reason: string | null;
  notes: string | null;
  created_at: string;
};

type Activity = {
  id: string;
  activity_type: string;
  subject: string | null;
  description: string | null;
  outcome: string | null;
  activity_at: string;
  created_by: string | null;
};

const statusStyles: Record<string, string> = {
  new: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  contacted: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20",
  follow_up: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20",
  visit_scheduled: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  trial: "bg-indigo-500/15 text-indigo-400 border-indigo-500/20",
  converted: "bg-green-500/15 text-green-400 border-green-500/20",
  lost: "bg-red-500/15 text-red-400 border-red-500/20",
};

const formatLabel = (value: string | null | undefined) => {
  if (!value) return "—";
  return value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatDate = (value: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function LeadDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const leadId = params.id;

  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [aiError, setAiError] = useState("");
  const [copied, setCopied] = useState(false);
  const [aiProvider, setAiProvider] = useState("");

  const fetchLeadDetails = useCallback(async () => {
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
        throw new Error("You do not have permission to view leads.");
      }

      const { data: leadData, error: leadError } = await supabase
        .from("leads")
        .select("*")
        .eq("id", leadId)
        .eq("gym_id", gymUser.gym_id)
        .maybeSingle();

      if (leadError) throw leadError;

      if (!leadData) {
        throw new Error("Lead not found or you do not have access.");
      }

      const { data: activityData, error: activityError } = await supabase
        .from("lead_activities")
        .select(
          "id, activity_type, subject, description, outcome, activity_at, created_by"
        )
        .eq("gym_id", gymUser.gym_id)
        .eq("lead_id", leadId)
        .order("activity_at", { ascending: false });

      if (activityError) throw activityError;

      setLead(leadData as Lead);
      setActivities((activityData || []) as Activity[]);
    } catch (err) {
      console.error("Lead details error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load lead details."
      );
    } finally {
      setLoading(false);
    }
  }, [leadId, router]);

  useEffect(() => {
    fetchLeadDetails();
  }, [fetchLeadDetails]);

  const generateFollowUp = async () => {
  if (!lead || aiLoading) return;

  setAiLoading(true);
  setAiError("");
  setAiMessage("");
  setCopied(false);

  try {
    const response = await fetch("/api/ai/leads/follow-up", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        leadId: lead.id,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Unable to generate AI follow-up."
      );
    }

    if (!data.success || typeof data.message !== "string") {
      throw new Error("Invalid AI response.");
    }

    setAiMessage(data.message);
    setAiProvider(data.provider || "AI");
  } catch (err) {
    setAiError(
      err instanceof Error
        ? err.message
        : "Something went wrong."
    );
  } finally {
    setAiLoading(false);
  }
};

const copyAIMessage = async () => {
  if (!aiMessage) return;

  try {
    await navigator.clipboard.writeText(aiMessage);
    setCopied(true);

    window.setTimeout(() => {
      setCopied(false);
    }, 2000);
  } catch {
    setAiError("Unable to copy message. Please copy it manually.");
  }
};

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-gray-400">
        <Loader2 className="mr-3 h-6 w-6 animate-spin" />
        Loading lead details...
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <Link
          href="/leads"
          className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Leads
        </Link>

        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
          <AlertCircle className="mb-3 h-8 w-8 text-red-400" />
          <h2 className="text-lg font-semibold text-white">
            Unable to load lead
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            {error || "This lead could not be found."}
          </p>

          <button
            onClick={fetchLeadDetails}
            className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/leads"
            className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to Leads
          </Link>

          <h1 className="text-2xl font-bold text-white md:text-3xl">
            Lead Details
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            View contact information, pipeline status and activity history.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
  {lead.status !== "converted" &&
    lead.status !== "lost" &&
    !lead.converted_member_id && (
      <Link
        href={`/leads/${lead.id}/convert`}
        className="rounded-xl border border-green-500/30 bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-500"
      >
        Convert to Member
      </Link>
    )}

  {lead.converted_member_id && (
    <Link
      href={`/members/${lead.converted_member_id}`}
      className="rounded-xl border border-green-500/30 bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-500"
    >
      View Member
    </Link>
  )}

  <Link
    href={`/leads/${lead.id}/activity/new`}
    className="rounded-xl border border-cyan-500/30 bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500"
  >
    + Log Activity
  </Link>

  <Link
    href={`/leads/${lead.id}/edit`}
    className="rounded-xl border border-blue-500/30 bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
  >
    Edit Lead
  </Link>
</div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Lead Profile */}
          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400">
                  <User size={28} />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-white">
                    {lead.full_name}
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Lead ID: {lead.id.slice(0, 8).toUpperCase()}
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  statusStyles[lead.status] ||
                  "border-white/10 bg-white/5 text-gray-300"
                }`}
              >
                {formatLabel(lead.status)}
              </span>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-5 border-t border-white/10 pt-6 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs text-gray-500">Phone Number</p>
                <div className="flex items-center gap-2 text-sm text-gray-200">
                  <Phone size={16} className="text-blue-400" />
                  {lead.phone || "Not provided"}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs text-gray-500">Email Address</p>
                <div className="flex items-center gap-2 break-all text-sm text-gray-200">
                  <Mail size={16} className="shrink-0 text-blue-400" />
                  {lead.email || "Not provided"}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs text-gray-500">Lead Source</p>
                <p className="text-sm text-gray-200">
                  {formatLabel(lead.source)}
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs text-gray-500">Interested Plan</p>
                <p className="text-sm text-gray-200">
                  {lead.interested_plan || "Not specified"}
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs text-gray-500">Created On</p>
                <p className="flex items-center gap-2 text-sm text-gray-200">
                  <Calendar size={16} className="text-blue-400" />
                  {formatDate(lead.created_at)}
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs text-gray-500">Last Contacted</p>
                <p className="flex items-center gap-2 text-sm text-gray-200">
                  <Clock size={16} className="text-blue-400" />
                  {formatDate(lead.last_contacted_at)}
                </p>
              </div>
            </div>
          </section>

          {/* AI Follow-up Generator */}
<section className="rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-purple-500/5 p-6">
  <div className="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h3 className="flex items-center gap-2 font-semibold text-white">
        <Sparkles size={19} className="text-blue-400" />
        GymOS AI Follow-up
      </h3>

      <p className="mt-2 text-sm text-gray-400">
  Generate a personalized follow-up message for this lead.
</p>

<div className="mt-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-3">
  <p className="text-xs leading-6 text-gray-300">
    <span className="font-semibold text-blue-300">
      AI data notice:
    </span>{" "}
    Generating a follow-up sends this lead&apos;s name, source,
    interested plan, status, contact dates and notes to the
    configured AI provider for processing. Avoid including
    sensitive personal information in lead notes. Review the
    generated message before sharing it with the lead.
  </p>
</div>
    </div>

    <button
      onClick={generateFollowUp}
      disabled={
        aiLoading ||
        lead.status === "converted" ||
        lead.status === "lost"
      }
      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {aiLoading ? (
        <>
          <Loader2 size={17} className="animate-spin" />
          Generating...
        </>
      ) : (
        <>
          <Sparkles size={17} />
          {aiMessage ? "Generate Again" : "Generate Message"}
        </>
      )}
    </button>
  </div>

  {aiError && (
    <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
      <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />

      <div>
        <p className="text-sm text-red-300">{aiError}</p>

        <button
          onClick={generateFollowUp}
          disabled={aiLoading}
          className="mt-2 text-xs font-semibold text-red-300 hover:text-white"
        >
          Try Again
        </button>
      </div>
    </div>
  )}

  {aiLoading && (
    <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-6 text-center">
      <Loader2 className="mx-auto mb-3 h-7 w-7 animate-spin text-blue-400" />

      <p className="text-sm font-medium text-white">
        GymOS AI is preparing your message...
      </p>

      <p className="mt-1 text-xs text-gray-500">
        This usually takes a few seconds.
      </p>
    </div>
  )}

  {aiMessage && !aiLoading && (
    <div className="mt-5 rounded-xl border border-white/10 bg-[#080d16] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">
            Generated Follow-up Message
          </p>

          <p className="mt-1 text-xs text-blue-400">
            Powered by {aiProvider}
          </p>
        </div>

        <button
          onClick={copyAIMessage}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-gray-200 transition hover:bg-white/10"
        >
          {copied ? (
            <>
              <Check size={15} className="text-green-400" />
              Copied
            </>
          ) : (
            <>
              <Copy size={15} />
              Copy Message
            </>
          )}
        </button>
      </div>

      <div className="whitespace-pre-wrap text-sm leading-7 text-gray-300">
        {aiMessage}
      </div>

      <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-gray-500">
        <RefreshCw size={13} />
        Review the message before sending it to the lead.
      </div>
    </div>
  )}
</section>

          {/* Notes */}
          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-white">
              <FileText size={18} className="text-blue-400" />
              Lead Notes
            </h3>

            <p className="whitespace-pre-wrap text-sm leading-7 text-gray-300">
              {lead.notes || "No notes have been added to this lead."}
            </p>

            {lead.lost_reason && (
              <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/5 p-4">
                <p className="mb-1 text-xs font-semibold text-red-400">
                  Lost Reason
                </p>
                <p className="text-sm text-gray-300">{lead.lost_reason}</p>
              </div>
            )}
          </section>

          {/* Activity History */}
          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-semibold text-white">
                <MessageSquare size={18} className="text-blue-400" />
                Activity History
              </h3>

              <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-gray-400">
                {activities.length} Records
              </span>
            </div>

            {activities.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 py-10 text-center">
                <MessageSquare className="mx-auto mb-3 h-8 w-8 text-gray-600" />
                <p className="text-sm font-medium text-gray-300">
                  No activity recorded yet
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Calls, messages, visits and follow-ups will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {activities.map((activity) => (
                  <div key={activity.id} className="flex gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                      {activity.activity_type === "call" ? (
                        <Phone size={18} />
                      ) : activity.activity_type === "email" ? (
                        <Mail size={18} />
                      ) : (
                        <MessageSquare size={18} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 border-b border-white/5 pb-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-white">
                          {activity.subject ||
                            formatLabel(activity.activity_type)}
                        </p>
                        <span className="text-xs text-gray-500">
                          {formatDateTime(activity.activity_at)}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-blue-400">
                        {formatLabel(activity.activity_type)}
                        {activity.outcome
                          ? ` · ${formatLabel(activity.outcome)}`
                          : ""}
                      </p>

                      {activity.description && (
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-400">
                          {activity.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Follow-up Summary */}
        <aside className="space-y-6">
          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h3 className="mb-5 flex items-center gap-2 font-semibold text-white">
              <TrendingUp size={18} className="text-blue-400" />
              Pipeline Summary
            </h3>

            <div className="space-y-5">
              <div>
                <p className="mb-1 text-xs text-gray-500">Current Status</p>
                <p className="text-sm font-semibold text-white">
                  {formatLabel(lead.status)}
                </p>
              </div>

              <div>
                <p className="mb-1 text-xs text-gray-500">Next Follow-up</p>
                <p className="text-sm font-semibold text-white">
                  {formatDate(lead.next_follow_up_at)}
                </p>
              </div>

              <div>
                <p className="mb-1 text-xs text-gray-500">Converted On</p>
                <p className="text-sm font-semibold text-white">
                  {formatDate(lead.converted_at)}
                </p>
              </div>

              <div>
                <p className="mb-1 text-xs text-gray-500">Assigned User</p>
                <p className="break-all text-sm text-gray-300">
                  {lead.assigned_to
                    ? `${lead.assigned_to.slice(0, 8)}...`
                    : "Unassigned"}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">
            <h3 className="text-sm font-semibold text-white">
              CRM Activity
            </h3>
            <p className="mt-2 text-xs leading-6 text-gray-400">
              Keep every interaction recorded. Your team can use the activity
              timeline to track calls, messages, visits and follow-ups.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default function LeadDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-gray-400">
          <Loader2 className="mr-3 h-6 w-6 animate-spin" />
          Loading...
        </div>
      }
    >
      <LeadDetailsContent />
    </Suspense>
  );
}