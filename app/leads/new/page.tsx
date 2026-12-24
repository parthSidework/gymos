"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  UserPlus,
  Loader2,
  AlertCircle,
  Save,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type StaffMember = {
  user_id: string;
  role: string;
};

type FormData = {
  full_name: string;
  email: string;
  phone: string;
  source: string;
  interested_plan: string;
  status: string;
  assigned_to: string;
  next_follow_up_at: string;
  notes: string;
};

const initialForm: FormData = {
  full_name: "",
  email: "",
  phone: "",
  source: "walk_in",
  interested_plan: "",
  status: "new",
  assigned_to: "",
  next_follow_up_at: "",
  notes: "",
};

const sources = [
  { value: "walk_in", label: "Walk-in" },
  { value: "website", label: "Website" },
  { value: "referral", label: "Referral" },
  { value: "social_media", label: "Social Media" },
  { value: "phone_call", label: "Phone Call" },
  { value: "advertisement", label: "Advertisement" },
  { value: "other", label: "Other" },
];

const statuses = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "follow_up", label: "Follow-up" },
  { value: "visit_scheduled", label: "Visit Scheduled" },
  { value: "trial", label: "Trial" },
  { value: "converted", label: "Converted" },
  { value: "lost", label: "Lost" },
];

export default function NewLeadPage() {
  const router = useRouter();
  const supabase = createClient();

  const [form, setForm] = useState<FormData>(initialForm);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [gymId, setGymId] = useState("");
  const [userId, setUserId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    initializePage();
  }, []);

  async function initializePage() {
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

      setUserId(user.id);

      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (gymError || !gymUser) {
        throw new Error("Unable to verify your gym access.");
      }

      if (!["owner", "admin", "staff"].includes(gymUser.role)) {
        throw new Error("You do not have permission to create leads.");
      }

      setGymId(gymUser.gym_id);

      const { data: teamMembers, error: teamError } = await supabase
        .from("gym_users")
        .select("user_id, role")
        .eq("gym_id", gymUser.gym_id)
        .in("role", ["owner", "admin", "staff"]);

      if (teamError) {
        throw teamError;
      }

      setStaff(teamMembers || []);
    } catch (err: any) {
      setError(err.message || "Unable to initialize the form.");
    } finally {
      setLoading(false);
    }
  }

  function updateField(
    field: keyof FormData,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    setError("");

    if (!form.full_name.trim()) {
      setError("Lead name is required.");
      return;
    }

    if (!form.phone.trim() && !form.email.trim()) {
      setError("Please provide either a phone number or email address.");
      return;
    }

    if (form.assigned_to && !staff.some(
      (member) => member.user_id === form.assigned_to
    )) {
      setError("Please select a valid team member.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user || user.id !== userId) {
        throw new Error("Your session could not be verified. Please log in again.");
      }

      const { error: insertError } = await supabase
        .from("leads")
        .insert({
          gym_id: gymId,
          full_name: form.full_name.trim(),
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          source: form.source,
          interested_plan: form.interested_plan.trim() || null,
          status: form.status,
          assigned_to: form.assigned_to || null,
          next_follow_up_at: form.next_follow_up_at
            ? new Date(form.next_follow_up_at).toISOString()
            : null,
          notes: form.notes.trim() || null,
          created_by: user.id,
        });

      if (insertError) {
        throw insertError;
      }

      router.push("/leads");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Unable to create lead.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080b12]">
        <Loader2 size={32} className="animate-spin text-blue-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080b12] p-4 text-white sm:p-8">
      <div className="mx-auto max-w-4xl">

        <button
          onClick={() => router.push("/leads")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Leads
        </button>

        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold tracking-wider text-blue-400">
            CUSTOMER RELATIONSHIP MANAGEMENT
          </p>

          <h1 className="text-3xl font-bold">
            Add New Lead
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Add a new prospect to your gym's sales pipeline.
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-7">

          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h2 className="mb-6 flex items-center gap-2 text-lg font-semibold">
              <UserPlus size={19} className="text-blue-400" />
              Lead Information
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm text-gray-300">
                  Full Name *
                </label>

                <input
                  required
                  value={form.full_name}
                  onChange={(e) => updateField("full_name", e.target.value)}
                  placeholder="Enter lead's full name"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Email Address
                </label>

                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="example@email.com"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Phone Number
                </label>

                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  placeholder="Enter phone number"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />

                <p className="mt-2 text-xs text-gray-500">
                  At least one contact method is required.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Lead Source *
                </label>

                <select
                  value={form.source}
                  onChange={(e) => updateField("source", e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  {sources.map((source) => (
                    <option key={source.value} value={source.value}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Interested Membership Plan
                </label>

                <input
                  value={form.interested_plan}
                  onChange={(e) => updateField("interested_plan", e.target.value)}
                  placeholder="e.g. Monthly, Quarterly, Annual"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h2 className="mb-6 text-lg font-semibold">
              Sales Pipeline
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Lead Status *
                </label>

                <select
                  value={form.status}
                  onChange={(e) => updateField("status", e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  {statuses.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Assign To
                </label>

                <select
                  value={form.assigned_to}
                  onChange={(e) => updateField("assigned_to", e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">Unassigned</option>

                  {staff.map((member) => (
                    <option key={member.user_id} value={member.user_id}>
                      {member.role.toUpperCase()} — {member.user_id.slice(0, 8)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm text-gray-300">
                  Next Follow-up Date & Time
                </label>

                <input
                  type="datetime-local"
                  value={form.next_follow_up_at}
                  onChange={(e) =>
                    updateField("next_follow_up_at", e.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h2 className="mb-5 text-lg font-semibold">
              Additional Notes
            </h2>

            <textarea
              rows={5}
              value={form.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              placeholder="Add enquiry details, customer requirements or other useful information..."
              className="w-full resize-none rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
            />
          </section>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => router.push("/leads")}
              className="rounded-xl border border-white/10 px-6 py-3 text-sm font-semibold text-gray-300 hover:bg-white/5"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3 text-sm font-semibold transition hover:bg-blue-500 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}

              {saving ? "Saving Lead..." : "Create Lead"}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}