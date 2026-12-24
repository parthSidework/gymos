"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Save,
  UserRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type TrainerForm = {
  full_name: string;
  email: string;
  phone: string;
  specialization: string;
  employment_type: string;
  joining_date: string;
  status: string;
  notes: string;
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-white outline-none focus:border-blue-500";

const labelClass =
  "mb-2 block text-sm font-medium text-gray-300";

function EditTrainerContent() {
  const params = useParams();
  const router = useRouter();
  const trainerId = params.id as string;

  const [form, setForm] = useState<TrainerForm>({
    full_name: "",
    email: "",
    phone: "",
    specialization: "",
    employment_type: "full_time",
    joining_date: "",
    status: "active",
    notes: "",
  });

  const [gymId, setGymId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (trainerId) {
      fetchTrainer();
    }
  }, [trainerId]);

  async function fetchTrainer() {
    setLoading(true);
    setError("");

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
      setError("Unable to identify your gym account.");
      setLoading(false);
      return;
    }

    if (!["owner", "admin"].includes(gymUser.role)) {
      setError("You do not have permission to edit trainers.");
      setLoading(false);
      return;
    }

    setGymId(gymUser.gym_id);

    const { data: trainer, error: trainerError } = await supabase
      .from("trainers")
      .select("*")
      .eq("id", trainerId)
      .eq("gym_id", gymUser.gym_id)
      .maybeSingle();

    if (trainerError || !trainer) {
      setError(
        trainerError?.message || "Trainer not found or access denied."
      );
      setLoading(false);
      return;
    }

    setForm({
      full_name: trainer.full_name || "",
      email: trainer.email || "",
      phone: trainer.phone || "",
      specialization: trainer.specialization || "",
      employment_type: trainer.employment_type || "full_time",
      joining_date: trainer.joining_date || "",
      status: trainer.status || "active",
      notes: trainer.notes || "",
    });

    setLoading(false);
  }

  function handleChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (!form.full_name.trim()) {
      setError("Please enter the trainer's full name.");
      return;
    }

    if (!form.phone.trim()) {
      setError("Please enter the trainer's phone number.");
      return;
    }

    if (!form.joining_date) {
      setError("Please select a joining date.");
      return;
    }

    setSaving(true);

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

      if (
        gymError ||
        !gymUser ||
        gymUser.gym_id !== gymId ||
        !["owner", "admin"].includes(gymUser.role)
      ) {
        setError("You are not authorized to update this trainer.");
        return;
      }

      const { error: updateError } = await supabase
        .from("trainers")
        .update({
          full_name: form.full_name.trim(),
          email: form.email.trim() || null,
          phone: form.phone.trim(),
          specialization: form.specialization.trim() || null,
          employment_type: form.employment_type,
          joining_date: form.joining_date,
          status: form.status,
          notes: form.notes.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", trainerId)
        .eq("gym_id", gymId);

      if (updateError) {
        throw updateError;
      }

      router.push("/trainers");
      router.refresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update trainer."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-400">
        <Loader2 className="mr-3 animate-spin" size={22} />
        Loading trainer...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-4xl">
        <button
          onClick={() => router.push("/trainers")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Trainers
        </button>

        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <UserRound size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold md:text-3xl">
              Edit Trainer
            </h1>
            <p className="text-sm text-gray-400">
              Update trainer profile and employment information.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h2 className="mb-5 text-lg font-semibold">
              Personal Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClass}>Full Name *</label>
                <input
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Phone Number *</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h2 className="mb-5 text-lg font-semibold">
              Professional Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Specialization</label>
                <input
                  name="specialization"
                  value={form.specialization}
                  onChange={handleChange}
                  placeholder="e.g. Weight Training"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Employment Type</label>
                <select
                  name="employment_type"
                  value={form.employment_type}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="full_time">Full Time</option>
                  <option value="part_time">Part Time</option>
                  <option value="freelance">Freelance</option>
                </select>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h2 className="mb-5 text-lg font-semibold">
              Employment Details
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Joining Date *</label>
                <input
                  type="date"
                  name="joining_date"
                  value={form.joining_date}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="on_leave">On Leave</option>
                </select>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#111722] p-6">
            <h2 className="mb-5 text-lg font-semibold">
              Additional Notes
            </h2>

            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={4}
              placeholder="Additional information about this trainer..."
              className={inputClass}
            />
          </section>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => router.push("/trainers")}
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-gray-300 hover:bg-white/5"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="animate-spin" size={17} />
              ) : (
                <Save size={17} />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
export default function EditTrainerPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-400">
          <Loader2 className="mr-3 animate-spin" size={22} />
          Loading trainer...
        </main>
      }
    >
      <EditTrainerContent />
    </Suspense>
  );
}