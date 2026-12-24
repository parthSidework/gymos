"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  IndianRupee,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  X,
  Save,
  CalendarDays,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Compensation = {
  id: string;
  gym_id: string;
  trainer_id: string;
  compensation_type: string;
  base_amount: number;
  commission_rate: number;
  currency: string;
  effective_from: string;
  effective_to: string | null;
  notes: string | null;
  created_at: string;
};

type FormData = {
  compensation_type: string;
  base_amount: string;
  commission_rate: string;
  currency: string;
  effective_from: string;
  effective_to: string;
  notes: string;
};

const initialForm: FormData = {
  compensation_type: "fixed_monthly",
  base_amount: "0",
  commission_rate: "0",
  currency: "INR",
  effective_from: "",
  effective_to: "",
  notes: "",
};

function CompensationContent() {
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

  const [records, setRecords] = useState<Compensation[]>([]);
  const [form, setForm] = useState<FormData>(initialForm);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    setForm((current) => ({
      ...current,
      effective_from: new Date().toLocaleDateString("en-CA"),
    }));
  }, []);

  useEffect(() => {
    if (trainerId) {
      fetchData();
    }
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
        throw new Error("Unable to verify your gym access.");
      }

      if (!["owner", "admin"].includes(gymUser.role)) {
        throw new Error(
          "Only gym owners and admins can manage trainer compensation."
        );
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

      const { data, error: recordsError } = await supabase
        .from("trainer_compensation")
        .select("*")
        .eq("gym_id", gymUser.gym_id)
        .eq("trainer_id", trainerId)
        .order("effective_from", { ascending: false });

      if (recordsError) throw recordsError;

      setRecords((data || []) as Compensation[]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load compensation records."
      );
    } finally {
      setLoading(false);
    }
  }

  function openAddForm() {
    setEditingId(null);
    setForm({
      ...initialForm,
      effective_from: new Date().toLocaleDateString("en-CA"),
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(record: Compensation) {
    setEditingId(record.id);

    setForm({
      compensation_type: record.compensation_type,
      base_amount: String(record.base_amount ?? 0),
      commission_rate: String(record.commission_rate ?? 0),
      currency: record.currency || "INR",
      effective_from: record.effective_from,
      effective_to: record.effective_to || "",
      notes: record.notes || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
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
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (gymError || !gymUser) {
        throw new Error("Unable to verify gym access.");
      }

      if (
        gymUser.gym_id !== gymId ||
        !["owner", "admin"].includes(gymUser.role)
      ) {
        throw new Error("You are not authorized to manage compensation.");
      }

      const baseAmount = Number(form.base_amount);
      const commissionRate = Number(form.commission_rate);

      if (!Number.isFinite(baseAmount) || baseAmount < 0) {
        throw new Error("Enter a valid base amount.");
      }

      if (
        !Number.isFinite(commissionRate) ||
        commissionRate < 0 ||
        commissionRate > 100
      ) {
        throw new Error("Commission rate must be between 0 and 100.");
      }

      if (!form.effective_from) {
        throw new Error("Please select an effective start date.");
      }

      if (
        form.effective_to &&
        form.effective_to < form.effective_from
      ) {
        throw new Error("End date cannot be earlier than start date.");
      }

      const payload = {
        compensation_type: form.compensation_type,
        base_amount: baseAmount,
        commission_rate: commissionRate,
        currency: form.currency,
        effective_from: form.effective_from,
        effective_to: form.effective_to || null,
        notes: form.notes.trim() || null,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from("trainer_compensation")
          .update({
            ...payload,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingId)
          .eq("gym_id", gymId)
          .eq("trainer_id", trainerId);

        if (updateError) throw updateError;

        setSuccess("Compensation record updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("trainer_compensation")
          .insert({
            ...payload,
            gym_id: gymId,
            trainer_id: trainerId,
            created_by: user.id,
          });

        if (insertError) throw insertError;

        setSuccess("Compensation record added successfully.");
      }

      closeForm();
      await fetchData();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save compensation."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(record: Compensation) {
    const confirmed = window.confirm(
      `Delete this compensation record?\n\nType: ${record.compensation_type.replaceAll("_", " ")}\nAmount: ${record.currency} ${record.base_amount}\n\nThis action cannot be undone.`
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
        throw new Error("You are not authorized to delete this record.");
      }

      const { error: deleteError } = await supabase
        .from("trainer_compensation")
        .delete()
        .eq("id", record.id)
        .eq("gym_id", gymId)
        .eq("trainer_id", trainerId);

      if (deleteError) throw deleteError;

      setRecords((current) =>
        current.filter((item) => item.id !== record.id)
      );

      setSuccess("Compensation record deleted successfully.");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete compensation record."
      );
    }
  }

  function formatAmount(amount: number, currency: string) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      maximumFractionDigits: 2,
    }).format(amount || 0);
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
        <Loader2 className="animate-spin" size={32} />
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
              className="mb-4 flex items-center gap-2 text-sm text-gray-400 transition hover:text-cyan-400"
            >
              <ArrowLeft size={16} />
              Back to Trainer Profile
            </button>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Compensation Management
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Manage salary and compensation for {trainerName}.
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-black transition hover:bg-cyan-400"
          >
            <Plus size={18} />
            Add Compensation
          </button>
        </div>

        {/* Messages */}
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

        {/* Form */}
        {showForm && (
          <div className="mb-8 rounded-2xl border border-white/10 bg-[#111722] p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold">
                {editingId ? "Edit Compensation" : "Add Compensation"}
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
                    Compensation Type *
                  </label>

                  <select
                    value={form.compensation_type}
                    onChange={(e) =>
                      setForm({ ...form, compensation_type: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  >
                    <option value="fixed_monthly">Fixed Monthly</option>
                    <option value="hourly">Hourly</option>
                    <option value="per_session">Per Session</option>
                    <option value="commission">Commission</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Currency
                  </label>

                  <select
                    value={form.currency}
                    onChange={(e) =>
                      setForm({ ...form, currency: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  >
                    <option value="INR">INR - Indian Rupee</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="GBP">GBP - British Pound</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Base Amount *
                  </label>

                  <div className="relative">
                    <IndianRupee
                      size={16}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    />

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={form.base_amount}
                      onChange={(e) =>
                        setForm({ ...form, base_amount: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#0b1019] py-3 pl-10 pr-4 text-sm outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Commission Rate (%)
                  </label>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.commission_rate}
                    onChange={(e) =>
                      setForm({ ...form, commission_rate: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  />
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
                    value={form.effective_to}
                    onChange={(e) =>
                      setForm({ ...form, effective_to: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Leave empty if this compensation is ongoing.
                  </p>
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
                  placeholder="Additional compensation details..."
                  className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-black transition hover:bg-cyan-400 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Compensation"
                      : "Save Compensation"}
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

        {/* Compensation Records */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">
          <div className="border-b border-white/10 p-5">
            <h2 className="text-lg font-semibold">
              Compensation History
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              {records.length} compensation record(s)
            </p>
          </div>

          {records.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400">
                <IndianRupee size={25} />
              </div>

              <h3 className="text-lg font-semibold">
                No Compensation Records
              </h3>

              <p className="mt-2 text-sm text-gray-400">
                Add the first compensation record for this trainer.
              </p>

              <button
                onClick={openAddForm}
                className="mt-5 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-black hover:bg-cyan-400"
              >
                Add First Record
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Type</th>
                    <th className="px-5 py-4">Base Amount</th>
                    <th className="px-5 py-4">Commission</th>
                    <th className="px-5 py-4">Effective Period</th>
                    <th className="px-5 py-4">Notes</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {records.map((record) => (
                    <tr key={record.id} className="transition hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <span className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-400">
                          {typeLabel(record.compensation_type)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold">
                        {formatAmount(record.base_amount, record.currency)}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-300">
                        {record.commission_rate}%
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-300">
                        <div className="flex items-center gap-2">
                          <CalendarDays size={14} className="text-gray-500" />
                          {formatDate(record.effective_from)}
                        </div>

                        <p className="mt-1 text-xs text-gray-500">
                          Until: {formatDate(record.effective_to)}
                        </p>
                      </td>

                      <td className="max-w-[180px] truncate px-5 py-4 text-sm text-gray-400">
                        {record.notes || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditForm(record)}
                            title="Edit compensation"
                            className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-2 text-blue-400 hover:bg-blue-500/20"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            onClick={() => deleteRecord(record)}
                            title="Delete compensation"
                            className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-400 hover:bg-red-500/20"
                          >
                            <Trash2 size={15} />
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
    </div>
  );
}

export default function CompensationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-cyan-400">
          <Loader2 size={32} className="animate-spin" />
        </div>
      }
    >
      <CompensationContent />
    </Suspense>
  );
}