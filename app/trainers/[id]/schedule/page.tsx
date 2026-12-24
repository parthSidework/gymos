"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  CalendarDays,
  Clock,
  MapPin,
  Save,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Schedule = {
  id: string;
  trainer_id: string;
  gym_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  session_type: string;
  location: string | null;
  effective_from: string;
  effective_until: string | null;
  status: string;
  notes: string | null;
};

type FormData = {
  day_of_week: string;
  start_time: string;
  end_time: string;
  session_type: string;
  location: string;
  effective_from: string;
  effective_until: string;
  status: string;
  notes: string;
};

const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const initialForm: FormData = {
  day_of_week: "1",
  start_time: "06:00",
  end_time: "07:00",
  session_type: "general",
  location: "",
  effective_from: "",
  effective_until: "",
  status: "active",
  notes: "",
};

function getLocalDate() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function ScheduleContent() {
  const router = useRouter();
  const params = useParams();
  const trainerId = params.id as string;
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [gymId, setGymId] = useState("");
  const [trainerName, setTrainerName] = useState("");

  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [form, setForm] = useState<FormData>(initialForm);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    setForm((current) => ({
      ...current,
      effective_from: getLocalDate(),
    }));
  }, []);

  useEffect(() => {
    if (trainerId) fetchData();
  }, [trainerId]);

  async function fetchData() {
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
        throw new Error("Unable to verify gym access.");
      }

      if (!["owner", "admin"].includes(gymUser.role)) {
        throw new Error("Only owners and admins can manage schedules.");
      }

      setGymId(gymUser.gym_id);

      const { data: trainer, error: trainerError } = await supabase
        .from("trainers")
        .select("id, full_name")
        .eq("id", trainerId)
        .eq("gym_id", gymUser.gym_id)
        .maybeSingle();

      if (trainerError || !trainer) {
        throw new Error("Trainer not found or access denied.");
      }

      setTrainerName(trainer.full_name);

      const { data, error: scheduleError } = await supabase
        .from("trainer_schedules")
        .select("*")
        .eq("gym_id", gymUser.gym_id)
        .eq("trainer_id", trainerId)
        .order("day_of_week", { ascending: true })
        .order("start_time", { ascending: true });

      if (scheduleError) throw scheduleError;

      setSchedules((data || []) as Schedule[]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load trainer schedules."
      );
    } finally {
      setLoading(false);
    }
  }

  function openAddForm() {
    setEditingId(null);
    setForm({
      ...initialForm,
      effective_from: getLocalDate(),
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(schedule: Schedule) {
    setEditingId(schedule.id);

    setForm({
      day_of_week: String(schedule.day_of_week),
      start_time: schedule.start_time.slice(0, 5),
      end_time: schedule.end_time.slice(0, 5),
      session_type: schedule.session_type,
      location: schedule.location || "",
      effective_from: schedule.effective_from,
      effective_until: schedule.effective_until || "",
      status: schedule.status,
      notes: schedule.notes || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (
        gymError ||
        !gymUser ||
        gymUser.gym_id !== gymId ||
        !["owner", "admin"].includes(gymUser.role)
      ) {
        throw new Error("You are not authorized to manage schedules.");
      }

      if (!form.effective_from) {
        throw new Error("Please select an effective start date.");
      }

      if (form.end_time <= form.start_time) {
        throw new Error("End time must be later than start time.");
      }

      if (
        form.effective_until &&
        form.effective_until < form.effective_from
      ) {
        throw new Error("Effective end date cannot be before start date.");
      }

      const payload = {
        day_of_week: Number(form.day_of_week),
        start_time: form.start_time,
        end_time: form.end_time,
        session_type: form.session_type,
        location: form.location.trim() || null,
        effective_from: form.effective_from,
        effective_until: form.effective_until || null,
        status: form.status,
        notes: form.notes.trim() || null,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from("trainer_schedules")
          .update({
            ...payload,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingId)
          .eq("gym_id", gymId)
          .eq("trainer_id", trainerId);

        if (updateError) throw updateError;

        setSuccess("Schedule updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("trainer_schedules")
          .insert({
            ...payload,
            gym_id: gymId,
            trainer_id: trainerId,
            created_by: user.id,
          });

        if (insertError) throw insertError;

        setSuccess("Schedule added successfully.");
      }

      closeForm();
      await fetchData();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save schedule."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteSchedule(schedule: Schedule) {
    const confirmed = window.confirm(
      `Delete this schedule?\n\n${days[schedule.day_of_week]}: ${schedule.start_time.slice(0, 5)} - ${schedule.end_time.slice(0, 5)}\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (
        gymError ||
        !gymUser ||
        gymUser.gym_id !== gymId ||
        !["owner", "admin"].includes(gymUser.role)
      ) {
        throw new Error("You are not authorized to delete this schedule.");
      }

      const { error: deleteError } = await supabase
        .from("trainer_schedules")
        .delete()
        .eq("id", schedule.id)
        .eq("gym_id", gymId)
        .eq("trainer_id", trainerId);

      if (deleteError) throw deleteError;

      setSchedules((current) =>
        current.filter((item) => item.id !== schedule.id)
      );

      setSuccess("Schedule deleted successfully.");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete schedule."
      );
    }
  }

  function formatDate(date: string | null) {
    if (!date) return "Ongoing";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function typeLabel(type: string) {
    return type.replaceAll("_", " ").replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-cyan-400">
        <Loader2 size={32} className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080b12] px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              onClick={() => router.push(`/trainers/${trainerId}`)}
              className="mb-4 flex items-center gap-2 text-sm text-gray-400 hover:text-cyan-400"
            >
              <ArrowLeft size={16} />
              Back to Trainer Profile
            </button>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Schedule Management
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Manage weekly sessions for {trainerName}.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-black hover:bg-cyan-400"
          >
            <Plus size={18} />
            Add Schedule
          </button>
        </div>

        {/* Notifications */}
        {error && !showForm && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
            {success}
          </div>
        )}

        {/* Add/Edit Form */}
        {showForm && (
          <div className="mb-8 rounded-2xl border border-white/10 bg-[#111722] p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold">
                {editingId ? "Edit Schedule" : "Add Schedule"}
              </h2>

              <button
                onClick={closeForm}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            {error && (
              <div className="mb-5 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Day of Week *
                  </label>

                  <select
                    value={form.day_of_week}
                    onChange={(e) =>
                      setForm({ ...form, day_of_week: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  >
                    {days.map((day, index) => (
                      <option key={day} value={index}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Session Type *
                  </label>

                  <select
                    value={form.session_type}
                    onChange={(e) =>
                      setForm({ ...form, session_type: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  >
                    <option value="general">General</option>
                    <option value="personal_training">Personal Training</option>
                    <option value="group_training">Group Training</option>
                    <option value="consultation">Consultation</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Start Time *
                  </label>

                  <input
                    type="time"
                    required
                    value={form.start_time}
                    onChange={(e) =>
                      setForm({ ...form, start_time: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    End Time *
                  </label>

                  <input
                    type="time"
                    required
                    value={form.end_time}
                    onChange={(e) =>
                      setForm({ ...form, end_time: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Location
                  </label>

                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) =>
                      setForm({ ...form, location: e.target.value })
                    }
                    placeholder="e.g. Main Gym, Studio A"
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Status
                  </label>

                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Effective From *
                  </label>

                  <input
                    type="date"
                    required
                    value={form.effective_from}
                    onChange={(e) =>
                      setForm({ ...form, effective_from: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Effective Until
                  </label>

                  <input
                    type="date"
                    value={form.effective_until}
                    onChange={(e) =>
                      setForm({ ...form, effective_until: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Notes
                </label>

                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
                  placeholder="Additional schedule details..."
                  className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-black hover:bg-cyan-400 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Schedule"
                      : "Save Schedule"}
                </button>

                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-white/10 px-6 py-3 text-sm text-gray-300 hover:bg-white/5"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Weekly Schedule */}
        <div className="space-y-5">
          {days.map((day, dayIndex) => {
            const daySchedules = schedules.filter(
              (schedule) => schedule.day_of_week === dayIndex
            );

            return (
              <div
                key={day}
                className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]"
              >
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                  <h2 className="font-semibold">{day}</h2>

                  <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs text-cyan-400">
                    {daySchedules.length} session(s)
                  </span>
                </div>

                {daySchedules.length === 0 ? (
                  <p className="px-5 py-5 text-sm text-gray-500">
                    No sessions scheduled.
                  </p>
                ) : (
                  <div className="divide-y divide-white/5">
                    {daySchedules.map((schedule) => (
                      <div
                        key={schedule.id}
                        className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 transition hover:bg-white/[0.02]"
                      >
                        <div className="flex flex-wrap items-center gap-5">
                          <div className="flex items-center gap-2 text-cyan-400">
                            <Clock size={17} />
                            <span className="text-sm font-semibold">
                              {schedule.start_time.slice(0, 5)} -{" "}
                              {schedule.end_time.slice(0, 5)}
                            </span>
                          </div>

                          <div>
                            <p className="text-sm font-medium">
                              {typeLabel(schedule.session_type)}
                            </p>

                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                              {schedule.location && (
                                <span className="flex items-center gap-1">
                                  <MapPin size={12} />
                                  {schedule.location}
                                </span>
                              )}

                              <span>
                                {formatDate(schedule.effective_from)} –{" "}
                                {formatDate(schedule.effective_until)}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`rounded-full px-3 py-1 text-xs ${
                              schedule.status === "active"
                                ? "bg-green-500/10 text-green-400"
                                : "bg-gray-500/10 text-gray-400"
                            }`}
                          >
                            {schedule.status}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditForm(schedule)}
                            title="Edit schedule"
                            className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-2 text-blue-400 hover:bg-blue-500/20"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            onClick={() => deleteSchedule(schedule)}
                            title="Delete schedule"
                            className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-400 hover:bg-red-500/20"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {schedules.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-[#111722] px-6 py-10 text-center">
            <CalendarDays
              size={32}
              className="mx-auto mb-3 text-cyan-400"
            />

            <h3 className="font-semibold">No Schedules Yet</h3>

            <p className="mt-2 text-sm text-gray-400">
              Create the first weekly schedule for this trainer.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrainerSchedulePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-cyan-400">
          <Loader2 size={32} className="animate-spin" />
        </div>
      }
    >
      <ScheduleContent />
    </Suspense>
  );
}