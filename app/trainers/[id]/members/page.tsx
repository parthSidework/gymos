"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  Users,
  CalendarDays,
  Search,
  X,
  Save,
  CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Trainer = {
  id: string;
  full_name: string;
};

type Member = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
};

type Assignment = {
  id: string;
  gym_id: string;
  trainer_id: string;
  member_id: string;
  start_date: string;
  end_date: string | null;
  status: string;
  notes: string | null;
  created_at: string;
};

type FormData = {
  member_id: string;
  start_date: string;
  end_date: string;
  status: "active" | "completed" | "cancelled";
  notes: string;
};

const emptyForm: FormData = {
  member_id: "",
  start_date: "",
  end_date: "",
  status: "active",
  notes: "",
};

function getLocalDate() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().split("T")[0];
}

function TrainerMembersContent() {
  const router = useRouter();
  const params = useParams();
  const trainerId = params.id as string;
  const supabase = createClient();

  const [trainer, setTrainer] = useState<Trainer | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [form, setForm] = useState<FormData>(emptyForm);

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
        throw new Error("Only gym owners and admins can manage assignments.");
      }

      const { data: trainerData, error: trainerError } = await supabase
        .from("trainers")
        .select("id, full_name")
        .eq("id", trainerId)
        .eq("gym_id", gymUser.gym_id)
        .single();

      if (trainerError || !trainerData) {
        throw new Error("Trainer not found or access denied.");
      }

      setTrainer(trainerData);

      const { data: memberData, error: memberError } = await supabase
        .from("members")
        .select("id, full_name, email, phone")
        .eq("gym_id", gymUser.gym_id)
        .eq("is_archived", false)
        .order("full_name");

      if (memberError) {
        throw memberError;
      }

      setMembers(memberData || []);

      const { data: assignmentData, error: assignmentError } =
        await supabase
          .from("trainer_member_assignments")
          .select(
            "id, gym_id, trainer_id, member_id, start_date, end_date, status, notes, created_at"
          )
          .eq("gym_id", gymUser.gym_id)
          .eq("trainer_id", trainerId)
          .order("created_at", { ascending: false });

      if (assignmentError) {
        throw assignmentError;
      }

      setAssignments(assignmentData || []);
    } catch (err: any) {
      setError(err.message || "Unable to load assignments.");
    } finally {
      setLoading(false);
    }
  }

  function openAddForm() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      start_date: getLocalDate(),
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(assignment: Assignment) {
  setEditingId(assignment.id);

  const validStatuses = ["active", "completed", "cancelled"] as const;

  const status = validStatuses.includes(
    assignment.status as (typeof validStatuses)[number]
  )
    ? (assignment.status as (typeof validStatuses)[number])
    : "active";

  setForm({
    member_id: assignment.member_id,
    start_date: assignment.start_date,
    end_date: assignment.end_date || "",
    status,
    notes: assignment.notes || "",
  });

  setError("");
  setSuccess("");
  setShowForm(true);
}

  async function saveAssignment(e: React.FormEvent) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (!form.member_id || !form.start_date) {
        throw new Error("Please select a member and start date.");
      }

      if (form.end_date && form.end_date < form.start_date) {
        throw new Error("End date cannot be before start date.");
      }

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

      if (gymError || !gymUser) {
        throw new Error("Unable to verify gym access.");
      }

      if (!["owner", "admin"].includes(gymUser.role)) {
        throw new Error("You do not have permission to manage assignments.");
      }

      const selectedMember = members.find(
        (member) => member.id === form.member_id
      );

      if (!selectedMember) {
        throw new Error("Please select a valid gym member.");
      }

      const payload = {
        gym_id: gymUser.gym_id,
        trainer_id: trainerId,
        member_id: form.member_id,
        start_date: form.start_date,
        end_date: form.end_date || null,
        status: form.status,
        notes: form.notes.trim() || null,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from("trainer_member_assignments")
          .update({
            ...payload,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingId)
          .eq("gym_id", gymUser.gym_id)
          .eq("trainer_id", trainerId);

        if (updateError) {
          throw updateError;
        }

        setSuccess("Assignment updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("trainer_member_assignments")
          .insert({
            ...payload,
            assigned_by: user.id,
          });

        if (insertError) {
          if (insertError.code === "23505") {
            throw new Error(
              "This member already has an active assignment with this trainer."
            );
          }

          throw insertError;
        }

        setSuccess("Member assigned successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      await fetchData();
    } catch (err: any) {
      setError(err.message || "Unable to save assignment.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAssignment(assignment: Assignment) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this assignment? This action cannot be undone."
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

      const { data: gymUser } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!gymUser || !["owner", "admin"].includes(gymUser.role)) {
        throw new Error("You do not have permission to delete assignments.");
      }

      const { error: deleteError } = await supabase
        .from("trainer_member_assignments")
        .delete()
        .eq("id", assignment.id)
        .eq("gym_id", gymUser.gym_id)
        .eq("trainer_id", trainerId);

      if (deleteError) {
        throw deleteError;
      }

      setSuccess("Assignment deleted successfully.");
      await fetchData();
    } catch (err: any) {
      setError(err.message || "Unable to delete assignment.");
    }
  }

  const filteredAssignments = useMemo(() => {
    return assignments.filter((assignment) => {
      const member = members.find((m) => m.id === assignment.member_id);

      const matchesSearch = member?.full_name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || assignment.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [assignments, members, search, statusFilter]);

  const activeCount = assignments.filter(
    (a) => a.status === "active"
  ).length;

  const completedCount = assignments.filter(
    (a) => a.status === "completed"
  ).length;

  const cancelledCount = assignments.filter(
    (a) => a.status === "cancelled"
  ).length;

  function getStatusStyle(status: string) {
    if (status === "active") {
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    }

    if (status === "completed") {
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    }

    return "bg-red-500/10 text-red-400 border-red-500/20";
  }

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
          onClick={() => router.push(`/trainers/${trainerId}`)}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Trainer Profile
        </button>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm text-blue-400">
              TRAINER MANAGEMENT
            </p>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Member Assignments
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Manage members assigned to{" "}
              <span className="font-semibold text-white">
                {trainer?.full_name}
              </span>
            </p>
          </div>

          <button
            onClick={openAddForm}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-500"
          >
            <Plus size={18} />
            Assign Member
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Assignments", value: assignments.length },
            { label: "Active", value: activeCount },
            { label: "Completed", value: completedCount },
            { label: "Cancelled", value: cancelledCount },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-white/10 bg-[#111722] p-5"
            >
              <p className="text-sm text-gray-400">{item.label}</p>
              <p className="mt-3 text-3xl font-bold">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member..."
              className="w-full rounded-xl border border-white/10 bg-[#111722] py-3 pl-11 pr-4 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Assignments</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">
          <div className="border-b border-white/10 p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <Users size={18} className="text-blue-400" />
              Assignment History
            </h2>
          </div>

          {filteredAssignments.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="mx-auto mb-4 text-gray-600" size={36} />

              <h3 className="font-semibold text-gray-300">
                No assignments found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Assign a gym member to this trainer to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/[0.03] text-gray-400">
                  <tr>
                    <th className="px-5 py-4 font-medium">Member</th>
                    <th className="px-5 py-4 font-medium">Start Date</th>
                    <th className="px-5 py-4 font-medium">End Date</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Notes</th>
                    <th className="px-5 py-4 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {filteredAssignments.map((assignment) => {
                    const member = members.find(
                      (m) => m.id === assignment.member_id
                    );

                    return (
                      <tr key={assignment.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-4">
                          <p className="font-semibold">
                            {member?.full_name || "Member unavailable"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {member?.phone || member?.email || ""}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-gray-300">
                          {assignment.start_date}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-gray-300">
                          {assignment.end_date || "Ongoing"}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-medium ${getStatusStyle(
                              assignment.status
                            )}`}
                          >
                            {assignment.status}
                          </span>
                        </td>

                        <td className="max-w-[200px] px-5 py-4 text-gray-400">
                          <span className="line-clamp-2">
                            {assignment.notes || "—"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openEditForm(assignment)}
                              title="Edit assignment"
                              className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-2 text-blue-400 hover:bg-blue-500/20"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              onClick={() => deleteAssignment(assignment)}
                              title="Delete assignment"
                              className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-400 hover:bg-red-500/20"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
            <div className="my-auto w-full max-w-xl rounded-2xl border border-white/10 bg-[#111722] p-6 shadow-2xl">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    {editingId ? "Edit Assignment" : "Assign Member"}
                  </h2>

                  <p className="mt-1 text-sm text-gray-400">
                    Manage this trainer's member assignment.
                  </p>
                </div>

                <button
                  onClick={() => setShowForm(false)}
                  className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={saveAssignment} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Select Member *
                  </label>

                  <select
                    required
                    value={form.member_id}
                    onChange={(e) =>
                      setForm({ ...form, member_id: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Choose a gym member</option>

                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.full_name}
                        {member.phone ? ` — ${member.phone}` : ""}
                      </option>
                    ))}
                  </select>

                  {members.length === 0 && (
                    <p className="mt-2 text-xs text-yellow-400">
                      No active gym members are available.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Start Date *
                    </label>

                    <input
                      type="date"
                      required
                      value={form.start_date}
                      onChange={(e) =>
                        setForm({ ...form, start_date: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      End Date
                    </label>

                    <input
                      type="date"
                      min={form.start_date || undefined}
                      value={form.end_date}
                      onChange={(e) =>
                        setForm({ ...form, end_date: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Assignment Status
                  </label>

                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as FormData["status"],
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Assignment Notes
                  </label>

                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    placeholder="Add assignment details..."
                    className="w-full resize-none rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-gray-300 hover:bg-white/5"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || members.length === 0}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Save size={17} />
                    )}

                    {editingId ? "Save Changes" : "Assign Member"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrainerMembersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080b12]">
          <Loader2 className="animate-spin text-blue-400" size={32} />
        </div>
      }
    >
      <TrainerMembersContent />
    </Suspense>
  );
}