"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  RotateCcw,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Member = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  membership_plan: string | null;
  archived_at: string | null;
};

export default function ArchivedMembersPage() {
  const router = useRouter();

  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchArchivedMembers();
  }, []);

  async function fetchArchivedMembers() {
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
        .select("gym_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (gymError || !gymUser) {
        throw new Error("Gym account not found.");
      }

      const { data, error: membersError } = await supabase
        .from("members")
        .select(
          "id, full_name, email, phone, membership_plan, archived_at"
        )
        .eq("gym_id", gymUser.gym_id)
        .eq("is_archived", true)
        .order("archived_at", { ascending: false });

      if (membersError) {
        throw new Error(membersError.message);
      }

      setMembers(data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load archived members."
      );
    } finally {
      setLoading(false);
    }
  }

  async function restoreMember(member: Member) {
    setRestoringId(member.id);
    setError("");
    setSuccess("");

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
        .maybeSingle();

      if (gymError || !gymUser) {
        throw new Error("Gym account not found.");
      }

      if (!["owner", "admin"].includes(gymUser.role)) {
        throw new Error("You don't have permission to restore members.");
      }

      const { data, error: restoreError } = await supabase
        .from("members")
        .update({
          is_archived: false,
          archived_at: null,
        })
        .eq("id", member.id)
        .eq("gym_id", gymUser.gym_id)
        .eq("is_archived", true)
        .select("id")
        .single();

      if (restoreError) {
        throw new Error(restoreError.message);
      }

      if (!data) {
        throw new Error("Member could not be restored.");
      }

      setMembers((previous) =>
        previous.filter((item) => item.id !== member.id)
      );

      setSuccess(`${member.full_name} restored successfully!`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to restore member."
      );
    } finally {
      setRestoringId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#080b12] p-6 text-white">
      <div className="mx-auto max-w-6xl">

        <button
          onClick={() => router.push("/members")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Members
        </button>

        <div className="mb-8 flex items-center gap-4">
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3">
            <Archive className="text-cyan-400" size={26} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">
              Archived Members
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              View and restore previously archived members.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <div className="mb-5 rounded-xl border border-white/5 bg-[#111722] p-5">
          <p className="text-sm text-gray-400">
            Total archived members
          </p>
          <p className="mt-2 text-3xl font-bold">
            {members.length}
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-20 text-gray-400">
            <Loader2 className="animate-spin" size={22} />
            Loading archived members...
          </div>
        ) : members.length === 0 ? (
          <div className="rounded-xl border border-white/5 bg-[#111722] py-16 text-center">
            <Archive
              size={38}
              className="mx-auto mb-4 text-gray-600"
            />
            <h2 className="text-lg font-semibold">
              No Archived Members
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Members you archive will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-white/5 bg-[#111722]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/5 bg-white/[0.02] text-gray-400">
                  <tr>
                    <th className="px-5 py-4">Member</th>
                    <th className="px-5 py-4">Phone</th>
                    <th className="px-5 py-4">Plan</th>
                    <th className="px-5 py-4">Archived On</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {members.map((member) => (
                    <tr
                      key={member.id}
                      className="border-b border-white/5 last:border-0"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-white">
                          {member.full_name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {member.email || "No email"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-gray-400">
                        {member.phone || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-400">
                        {member.membership_plan || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-400">
                        {member.archived_at
                          ? new Date(
                              member.archived_at
                            ).toLocaleDateString("en-IN")
                          : "—"}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => restoreMember(member)}
                          disabled={restoringId === member.id}
                          className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-400 transition hover:bg-cyan-500/20 disabled:opacity-50"
                        >
                          {restoringId === member.id ? (
                            <Loader2
                              size={14}
                              className="animate-spin"
                            />
                          ) : (
                            <RotateCcw size={14} />
                          )}

                          {restoringId === member.id
                            ? "Restoring..."
                            : "Restore"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}