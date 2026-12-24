"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  Briefcase,
  IndianRupee,
  Users,
  Clock,
  MapPin,
  Dumbbell,
  Pencil,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Trainer = {
  id: string;
  gym_id: string;
  full_name: string;
  email: string | null;
  phone: string;
  specialization: string | null;
  employment_type: string;
  joining_date: string;
  status: string;
  notes: string | null;
};

type Compensation = {
  id: string;
  compensation_type: string;
  base_amount: number;
  commission_rate: number;
  currency: string;
  effective_from: string;
  effective_to: string | null;
};

type Assignment = {
  id: string;
  member_id: string;
  start_date: string;
  end_date: string | null;
  status: string;
};

type Member = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
};

type Schedule = {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  session_type: string;
  location: string | null;
  status: string;
};

const cardClass =
  "rounded-2xl border border-white/10 bg-[#111722] p-5";

function formatLabel(value: string) {
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value: string) {
  if (!value) return "—";

  const [hours, minutes] = value.split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCurrency(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
}

function TrainerProfileContent() {
  const params = useParams();
  const router = useRouter();
  const trainerId = params.id as string;

  const [trainer, setTrainer] = useState<Trainer | null>(null);
  const [compensations, setCompensations] = useState<Compensation[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (trainerId) {
      fetchProfile();
    }
  }, [trainerId]);

  async function fetchProfile() {
    setLoading(true);
    setError("");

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

      if (gymError || !gymUser) {
        throw new Error("Unable to identify your gym account.");
      }

      if (!["owner", "admin"].includes(gymUser.role)) {
        throw new Error(
          "You do not have permission to view trainer profiles."
        );
      }

      const gymId = gymUser.gym_id;

      const { data: trainerData, error: trainerError } = await supabase
        .from("trainers")
        .select("*")
        .eq("id", trainerId)
        .eq("gym_id", gymId)
        .maybeSingle();

      if (trainerError || !trainerData) {
        throw new Error(
          trainerError?.message || "Trainer not found or access denied."
        );
      }

      setTrainer(trainerData as Trainer);

      const [
        compensationResult,
        assignmentResult,
        scheduleResult,
      ] = await Promise.all([
        supabase
          .from("trainer_compensation")
          .select(
            "id, compensation_type, base_amount, commission_rate, currency, effective_from, effective_to"
          )
          .eq("gym_id", gymId)
          .eq("trainer_id", trainerId)
          .order("effective_from", { ascending: false }),

        supabase
          .from("trainer_member_assignments")
          .select("id, member_id, start_date, end_date, status")
          .eq("gym_id", gymId)
          .eq("trainer_id", trainerId)
          .order("created_at", { ascending: false }),

        supabase
          .from("trainer_schedules")
          .select(
            "id, day_of_week, start_time, end_time, session_type, location, status"
          )
          .eq("gym_id", gymId)
          .eq("trainer_id", trainerId)
          .order("day_of_week", { ascending: true }),
      ]);

      if (compensationResult.error) {
        throw compensationResult.error;
      }

      if (assignmentResult.error) {
        throw assignmentResult.error;
      }

      if (scheduleResult.error) {
        throw scheduleResult.error;
      }

      const compensationData =
        (compensationResult.data || []) as Compensation[];

      const assignmentData =
        (assignmentResult.data || []) as Assignment[];

      const scheduleData =
        (scheduleResult.data || []) as Schedule[];

      setCompensations(compensationData);
      setAssignments(assignmentData);
      setSchedules(scheduleData);

      const memberIds = [
        ...new Set(assignmentData.map((item) => item.member_id)),
      ];

      if (memberIds.length > 0) {
        const { data: memberData, error: memberError } = await supabase
          .from("members")
          .select("id, full_name, phone, email")
          .eq("gym_id", gymId)
          .eq("is_archived", false)
          .in("id", memberIds);

        if (memberError) {
          throw memberError;
        }

        setMembers((memberData || []) as Member[]);
      } else {
        setMembers([]);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load trainer profile."
      );
    } finally {
      setLoading(false);
    }
  }

  const activeAssignments = assignments.filter(
    (item) => item.status === "active"
  );

  const activeSchedules = schedules.filter(
    (item) => item.status === "active"
  );

  const weekdays = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-400">
        <Loader2 className="mr-3 animate-spin" size={22} />
        Loading trainer profile...
      </main>
    );
  }

  if (error || !trainer) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080b12] p-5 text-white">
        <div className="max-w-lg rounded-2xl border border-white/10 bg-[#111722] p-8 text-center">
          <AlertCircle
            size={35}
            className="mx-auto mb-4 text-red-400"
          />
          <h2 className="text-xl font-bold">
            Unable to Load Trainer
          </h2>
          <p className="mt-3 text-sm text-gray-400">
            {error || "Trainer not found."}
          </p>

          <button
            onClick={() => router.push("/trainers")}
            className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold"
          >
            Back to Trainers
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => router.push("/trainers")}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white"
          >
            <ArrowLeft size={17} />
            Back to Trainers
          </button>

          <button
  onClick={() => router.push(`/trainers/${trainerId}/compensation`)}
  className="flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-sm font-semibold text-cyan-400 transition hover:bg-cyan-500/20"
>
  <IndianRupee size={17} />
  Manage Compensation
</button>

<button
  onClick={() => router.push(`/trainers/${trainerId}/schedule`)}
  className="flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm font-semibold text-blue-400 transition hover:bg-blue-500/20"
>
  <CalendarDays size={17} />
  Manage Schedule
</button>

<button
  onClick={() => router.push(`/trainers/${trainerId}/members`)}
  className="flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm font-semibold text-blue-400 transition hover:bg-blue-500/20"
>
  <Users size={17} />
  Manage Members
</button>

          <button
            onClick={() => router.push(`/trainers/${trainer.id}/edit`)}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500"
          >
            <Pencil size={16} />
            Edit Profile
          </button>
        </div>

        {/* Trainer Overview */}
        <section className={`${cardClass} mb-7`}>
          <div className="flex flex-col gap-6 md:flex-row md:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
              <UserRound size={40} />
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold md:text-3xl">
                  {trainer.full_name}
                </h1>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    trainer.status === "active"
                      ? "bg-green-500/10 text-green-400"
                      : trainer.status === "on_leave"
                      ? "bg-amber-500/10 text-amber-400"
                      : "bg-gray-500/10 text-gray-400"
                  }`}
                >
                  {formatLabel(trainer.status)}
                </span>
              </div>

              <p className="mt-2 text-sm text-gray-400">
                {trainer.specialization || "General Trainer"}
              </p>

              <p className="mt-2 text-xs text-gray-500">
                Trainer ID: {trainer.id}
              </p>
            </div>
          </div>
        </section>

        {/* Statistics */}
        <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className={cardClass}>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                <Users size={21} />
              </div>
              <div>
                <p className="text-sm text-gray-400">
                  Assigned Members
                </p>
                <p className="mt-1 text-2xl font-bold">
                  {activeAssignments.length}
                </p>
              </div>
            </div>
          </div>

          <div className={cardClass}>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-purple-500/10 p-3 text-purple-400">
                <CalendarDays size={21} />
              </div>
              <div>
                <p className="text-sm text-gray-400">
                  Active Schedules
                </p>
                <p className="mt-1 text-2xl font-bold">
                  {activeSchedules.length}
                </p>
              </div>
            </div>
          </div>

          <div className={cardClass}>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
                <Briefcase size={21} />
              </div>
              <div>
                <p className="text-sm text-gray-400">
                  Employment Type
                </p>
                <p className="mt-1 text-lg font-bold">
                  {formatLabel(trainer.employment_type)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Personal Information */}
        <section className={`${cardClass} mb-7`}>
          <h2 className="mb-5 text-lg font-semibold">
            Personal Information
          </h2>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="mb-2 text-xs text-gray-500">Email Address</p>
              <p className="flex items-center gap-2 text-sm text-gray-200">
                <Mail size={16} className="text-blue-400" />
                {trainer.email || "Not provided"}
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs text-gray-500">Phone Number</p>
              <p className="flex items-center gap-2 text-sm text-gray-200">
                <Phone size={16} className="text-blue-400" />
                {trainer.phone}
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs text-gray-500">Joining Date</p>
              <p className="flex items-center gap-2 text-sm text-gray-200">
                <CalendarDays size={16} className="text-blue-400" />
                {formatDate(trainer.joining_date)}
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs text-gray-500">Specialization</p>
              <p className="flex items-center gap-2 text-sm text-gray-200">
                <Dumbbell size={16} className="text-blue-400" />
                {trainer.specialization || "Not specified"}
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs text-gray-500">Employment Type</p>
              <p className="text-sm text-gray-200">
                {formatLabel(trainer.employment_type)}
              </p>
            </div>
          </div>

          {trainer.notes && (
            <div className="mt-6 border-t border-white/10 pt-5">
              <p className="mb-2 text-xs text-gray-500">
                Additional Notes
              </p>
              <p className="whitespace-pre-wrap text-sm text-gray-300">
                {trainer.notes}
              </p>
            </div>
          )}
        </section>

        {/* Compensation */}
        <section className={`${cardClass} mb-7`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-green-500/10 p-3 text-green-400">
              <IndianRupee size={21} />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Compensation Overview
              </h2>
              <p className="text-xs text-gray-500">
                Restricted to gym owners and administrators
              </p>
            </div>
          </div>

          {compensations.length === 0 ? (
            <p className="rounded-xl border border-white/5 bg-white/[0.02] p-5 text-sm text-gray-500">
              No compensation records have been added yet.
            </p>
          ) : (
            <div className="space-y-3">
              {compensations.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {formatLabel(item.compensation_type)}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Effective from {formatDate(item.effective_from)}
                        {item.effective_to
                          ? ` · Until ${formatDate(item.effective_to)}`
                          : " · No end date"}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-semibold text-green-400">
                        {formatCurrency(
                          item.base_amount,
                          item.currency || "INR"
                        )}
                      </p>

                      {Number(item.commission_rate) > 0 && (
                        <p className="mt-1 text-xs text-gray-400">
                          Commission: {item.commission_rate}%
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Assigned Members */}
        <section className={`${cardClass} mb-7`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
              <Users size={21} />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Assigned Members
              </h2>
              <p className="text-xs text-gray-500">
                Members currently assigned to this trainer
              </p>
            </div>
          </div>

          {activeAssignments.length === 0 ? (
            <p className="rounded-xl border border-white/5 bg-white/[0.02] p-5 text-sm text-gray-500">
              No active member assignments found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-gray-500">
                  <tr>
                    <th className="py-3 pr-4">Member</th>
                    <th className="py-3 pr-4">Phone</th>
                    <th className="py-3 pr-4">Start Date</th>
                    <th className="py-3">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {activeAssignments.map((assignment) => {
                    const member = members.find(
                      (item) => item.id === assignment.member_id
                    );

                    return (
                      <tr
                        key={assignment.id}
                        className="border-b border-white/5"
                      >
                        <td className="py-4 pr-4 font-medium">
                          {member?.full_name || "Member unavailable"}
                        </td>

                        <td className="py-4 pr-4 text-gray-400">
                          {member?.phone || "—"}
                        </td>

                        <td className="py-4 pr-4 text-gray-400">
                          {formatDate(assignment.start_date)}
                        </td>

                        <td className="py-4">
                          <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
                            Active
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Trainer Schedule */}
        <section className={cardClass}>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-purple-500/10 p-3 text-purple-400">
              <Clock size={21} />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Weekly Schedule
              </h2>
              <p className="text-xs text-gray-500">
                Trainer's configured recurring schedule
              </p>
            </div>
          </div>

          {activeSchedules.length === 0 ? (
            <p className="rounded-xl border border-white/5 bg-white/[0.02] p-5 text-sm text-gray-500">
              No active schedules have been configured.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {activeSchedules.map((schedule) => (
                <div
                  key={schedule.id}
                  className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold">
                      {weekdays[schedule.day_of_week] || "Unknown Day"}
                    </p>

                    <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs text-purple-400">
                      {formatLabel(schedule.session_type)}
                    </span>
                  </div>

                  <p className="mt-3 flex items-center gap-2 text-sm text-gray-300">
                    <Clock size={15} className="text-gray-500" />
                    {formatTime(schedule.start_time)} –{" "}
                    {formatTime(schedule.end_time)}
                  </p>

                  {schedule.location && (
                    <p className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                      <MapPin size={14} />
                      {schedule.location}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}

export default function TrainerProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-400">
          <Loader2 className="mr-3 animate-spin" size={22} />
          Loading trainer profile...
        </main>
      }
    >
      <TrainerProfileContent />
    </Suspense>
  );
}