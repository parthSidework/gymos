"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, UserPlus, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function NewTrainerPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
  full_name: "",
  email: "",
  phone: "",
  specialization: "",
  employment_type: "full_time",
  joining_date: "",
  status: "active",
  notes: "",
});

  useEffect(() => {
  const today = new Date();

  const formattedDate =
    today.getFullYear() +
    "-" +
    String(today.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(today.getDate()).padStart(2, "0");

  setForm((current) => ({
    ...current,
    joining_date: formattedDate,
  }));
}, []);

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500";

  const labelClass = "mb-2 block text-sm font-medium text-gray-300";

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();

    try {
      if (!form.full_name.trim()) {
        throw new Error("Trainer name is required.");
      }

      if (!form.phone.trim()) {
        throw new Error("Phone number is required.");
      }

      if (!form.joining_date) {
        throw new Error("Joining date is required.");
      }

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
        throw new Error("Unable to identify your gym account.");
      }

      if (!["owner", "admin"].includes(gymUser.role)) {
        throw new Error("Only gym owners and admins can add trainers.");
      }

      const { error: insertError } = await supabase
        .from("trainers")
        .insert({
          gym_id: gymUser.gym_id,
          full_name: form.full_name.trim(),
          email: form.email.trim() || null,
          phone: form.phone.trim(),
          specialization: form.specialization.trim() || null,
          employment_type: form.employment_type,
          joining_date: form.joining_date,
          status: form.status,
          notes: form.notes.trim() || null,
          created_by: userData.user.id,
        });

      if (insertError) {
        throw new Error(insertError.message);
      }

      router.push("/trainers");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-4xl">

        <button
          onClick={() => router.push("/trainers")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Trainers
        </button>

        <div className="mb-8 flex items-center gap-4">
          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <UserPlus size={26} />
          </div>

          <div>
            <h1 className="text-2xl font-bold md:text-3xl">
              Add New Trainer
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Add a trainer to your gym team.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-8 rounded-2xl border border-white/10 bg-[#111722] p-5 md:p-8"
        >
          {/* Personal Information */}
          <section>
            <h2 className="mb-5 text-lg font-semibold">
              Personal Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">

              <div className="md:col-span-2">
                <label className={labelClass}>Full Name *</label>
                <input
                  required
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="Enter trainer's full name"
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
                  placeholder="trainer@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Phone Number *</label>
                <input
                  required
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  className={inputClass}
                />
              </div>

            </div>
          </section>

          <div className="border-t border-white/10" />

          {/* Professional Information */}
          <section>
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
                  placeholder="e.g. Strength Training, Yoga, Cardio"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Employment Type *</label>
                <select
                  required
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

              <div>
                <label className={labelClass}>Joining Date *</label>
                <input
                  required
                  type="date"
                  name="joining_date"
                  value={form.joining_date}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Status *</label>
                <select
                  required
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

          <div className="border-t border-white/10" />

          {/* Additional Information */}
          <section>
            <h2 className="mb-5 text-lg font-semibold">
              Additional Information
            </h2>

            <label className={labelClass}>Notes</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={4}
              placeholder="Add qualifications, experience or other information..."
              className={inputClass}
            />
          </section>

          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3 border-t border-white/10 pt-6">
            <button
              type="button"
              onClick={() => router.push("/trainers")}
              disabled={loading}
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Saving Trainer...
                </>
              ) : (
                <>
                  <UserPlus size={17} />
                  Save Trainer
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
