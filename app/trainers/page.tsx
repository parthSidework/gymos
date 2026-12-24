"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dumbbell,
  Search,
  Plus,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Mail,
  Phone,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Trainer = {
  id: string;
  gym_id: string;
  full_name: string;
  email: string | null;
  phone: string;
  specialization: string | null;
  employment_type: "full_time" | "part_time" | "freelance";
  joining_date: string;
  status: "active" | "inactive" | "on_leave";
  created_at: string;
};

export default function TrainersPage() {
  const router = useRouter();

  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [employmentFilter, setEmploymentFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchTrainers();
  }, []);

  async function fetchTrainers() {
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
      setError("You do not have permission to manage trainers.");
      setLoading(false);
      return;
    }

    const { data, error: trainersError } = await supabase
      .from("trainers")
      .select("*")
      .eq("gym_id", gymUser.gym_id)
      .order("created_at", { ascending: false });

    if (trainersError) {
      setError(trainersError.message);
      setLoading(false);
      return;
    }

    setTrainers((data || []) as Trainer[]);
    setLoading(false);
  }

  const filteredTrainers = useMemo(() => {
    const searchTerm = search.toLowerCase().trim();

    return trainers.filter((trainer) => {
      const matchesSearch =
        trainer.full_name.toLowerCase().includes(searchTerm) ||
        trainer.email?.toLowerCase().includes(searchTerm) ||
        trainer.phone.includes(searchTerm) ||
        trainer.specialization?.toLowerCase().includes(searchTerm);

      const matchesStatus =
        statusFilter === "all" || trainer.status === statusFilter;

      const matchesEmployment =
        employmentFilter === "all" ||
        trainer.employment_type === employmentFilter;

      return matchesSearch && matchesStatus && matchesEmployment;
    });
  }, [trainers, search, statusFilter, employmentFilter]);

  async function deleteTrainer(trainer: Trainer) {
  const confirmed = window.confirm(
    `Delete trainer "${trainer.full_name}"?\n\nWARNING: This will also permanently delete their compensation records, schedules, and member assignments.\n\nThis action cannot be undone.`
  );

  if (!confirmed) return;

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

  if (
    gymError ||
    !gymUser ||
    !["owner", "admin"].includes(gymUser.role) ||
    gymUser.gym_id !== trainer.gym_id
  ) {
    setError("You are not authorized to delete this trainer.");
    return;
  }

  const { error: deleteError } = await supabase
    .from("trainers")
    .delete()
    .eq("id", trainer.id)
    .eq("gym_id", gymUser.gym_id);

  if (deleteError) {
    setError(deleteError.message);
    return;
  }

  setTrainers((current) =>
    current.filter((item) => item.id !== trainer.id)
  );
}

  const activeCount = trainers.filter(
    (trainer) => trainer.status === "active"
  ).length;

  const inactiveCount = trainers.filter(
    (trainer) => trainer.status === "inactive"
  ).length;

  const onLeaveCount = trainers.filter(
    (trainer) => trainer.status === "on_leave"
  ).length;

  function formatEmployment(value: string) {
    return value
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  function formatDate(value: string) {
    return new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              onClick={() => router.push("/dashboard")}
              className="mb-4 flex items-center gap-2 text-sm text-gray-400 hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                <Dumbbell size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-bold md:text-3xl">
                  Trainers
                </h1>
                <p className="text-sm text-gray-400">
                  Manage your gym trainers and coaching team
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => router.push("/trainers/new")}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-500"
          >
            <Plus size={18} />
            Add Trainer
          </button>
        </div>

        {/* Statistics */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <p className="text-sm text-gray-400">Total Trainers</p>
            <h2 className="mt-2 text-3xl font-bold">{trainers.length}</h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <p className="text-sm text-gray-400">Active</p>
            <h2 className="mt-2 text-3xl font-bold text-green-400">
              {activeCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <p className="text-sm text-gray-400">Inactive</p>
            <h2 className="mt-2 text-3xl font-bold text-gray-400">
              {inactiveCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
            <p className="text-sm text-gray-400">On Leave</p>
            <h2 className="mt-2 text-3xl font-bold text-amber-400">
              {onLeaveCount}
            </h2>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-white/10 bg-[#111722] px-4 py-3">
          <Search size={19} className="text-gray-500" />

          <input
            type="text"
            placeholder="Search by name, email, phone or specialization..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
          />
        </div>

        {/* Filters */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="on_leave">On Leave</option>
          </select>

          <select
            value={employmentFilter}
            onChange={(event) => setEmploymentFilter(event.target.value)}
            className="rounded-xl border border-white/10 bg-[#111722] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="all">All Employment Types</option>
            <option value="full_time">Full Time</option>
            <option value="part_time">Part Time</option>
            <option value="freelance">Freelance</option>
          </select>
        </div>

        {/* Directory Count */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-400">
            Showing{" "}
            <span className="font-semibold text-white">
              {filteredTrainers.length}
            </span>{" "}
            of {trainers.length} trainers
          </p>

          <button
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setEmploymentFilter("all");
            }}
            className="text-sm text-blue-400 transition hover:text-blue-300"
          >
            Reset Filters
          </button>
        </div>

        {/* Trainer Directory */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722]">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <h2 className="font-semibold">Trainer Directory</h2>
              <p className="mt-1 text-xs text-gray-500">
                {filteredTrainers.length} trainers found
              </p>
            </div>

            <button
              onClick={fetchTrainers}
              disabled={loading}
              className="rounded-lg border border-white/10 p-2 text-gray-400 transition hover:text-white disabled:opacity-50"
              title="Refresh trainers"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-gray-400">
              <Loader2 className="animate-spin" size={22} />
              Loading trainers...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center py-16 text-center">
              <AlertCircle size={30} className="mb-3 text-red-400" />
              <p className="font-medium text-red-400">
                Unable to load trainers
              </p>
              <p className="mt-2 max-w-lg px-4 text-sm text-gray-500">
                {error}
              </p>
              <button
                onClick={fetchTrainers}
                className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm"
              >
                Try Again
              </button>
            </div>
          ) : filteredTrainers.length === 0 ? (
            <div className="py-20 text-center">
              <Dumbbell size={38} className="mx-auto mb-4 text-gray-600" />

              <h3 className="font-semibold">
                {search || statusFilter !== "all" || employmentFilter !== "all"
                  ? "No matching trainers"
                  : "No trainers added yet"}
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                {trainers.length === 0
                  ? "Add your first trainer to start managing your coaching team."
                  : "Try changing your search or filters."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.02] text-gray-400">
                  <tr>
                    <th className="px-5 py-4">Trainer</th>
                    <th className="px-5 py-4">Contact</th>
                    <th className="px-5 py-4">Specialization</th>
                    <th className="px-5 py-4">Employment</th>
                    <th className="px-5 py-4">Joining Date</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTrainers.map((trainer) => (
                    <tr
                      key={trainer.id}
                      className="border-b border-white/5 transition hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium">{trainer.full_name}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {trainer.id.slice(0, 8)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <p className="flex items-center gap-2 text-gray-300">
                            <Phone size={13} className="text-gray-500" />
                            {trainer.phone}
                          </p>
                          <p className="flex items-center gap-2 text-xs text-gray-500">
                            <Mail size={13} />
                            {trainer.email || "No email"}
                          </p>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {trainer.specialization || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {formatEmployment(trainer.employment_type)}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {formatDate(trainer.joining_date)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            trainer.status === "active"
                              ? "bg-green-500/10 text-green-400"
                              : trainer.status === "on_leave"
                              ? "bg-amber-500/10 text-amber-400"
                              : "bg-gray-500/10 text-gray-400"
                          }`}
                        >
                          {formatEmployment(trainer.status)}
                        </span>
                      </td>
                                            <td className="px-5 py-4 text-right">
  <div className="flex items-center justify-end gap-2">
    <button
  onClick={() => router.push(`/trainers/${trainer.id}`)}
  className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-400 transition hover:bg-cyan-500/20"
>
  <Eye size={14} />
  View
</button>

    <button
      onClick={() =>
        router.push(`/trainers/${trainer.id}/edit`)
      }
      className="inline-flex items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-400 transition hover:bg-blue-500/20"
    >
      <Pencil size={14} />
      Edit
    </button>

    <button
      onClick={() => deleteTrainer(trainer)}
      className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/20"
    >
      <Trash2 size={14} />
      Delete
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
    </main>
  );
}
