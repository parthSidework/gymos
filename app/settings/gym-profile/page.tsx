"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type GymProfile = {
  name: string;
  email: string;
  phone: string;
  address: string;
};

export default function GymProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<GymProfile>({
    name: "",
    email: "",
    phone: "",
    address: "",
  });

  const [gymId, setGymId] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadGymProfile() {
      const supabase = createClient();

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data: gymUser, error: gymUserError } =
          await supabase
            .from("gym_users")
            .select("gym_id, role")
            .eq("user_id", user.id)
            .maybeSingle();

        if (gymUserError || !gymUser) {
          throw new Error("Your gym account could not be found.");
        }

        setGymId(gymUser.gym_id);
        setIsOwner(gymUser.role === "owner");

        const { data: gym, error: gymError } = await supabase
          .from("gyms")
          .select("id, name, email, phone, address")
          .eq("id", gymUser.gym_id)
          .single();

        if (gymError || !gym) {
          throw new Error("Unable to load your gym profile.");
        }

        setProfile({
          name: gym.name || "",
          email: gym.email || "",
          phone: gym.phone || "",
          address: gym.address || "",
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadGymProfile();
  }, [router]);

  function updateField(
    field: keyof GymProfile,
    value: string
  ) {
    setProfile((current) => ({
      ...current,
      [field]: value,
    }));
    setSuccess("");
  }

  async function handleSave() {
    if (!gymId || !isOwner) return;

    if (!profile.name.trim()) {
      setError("Gym name is required.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();

      const { data: userData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !userData.user) {
        router.replace("/login");
        return;
      }

      // Verify ownership again before saving.
      const { data: membership, error: membershipError } =
        await supabase
          .from("gym_users")
          .select("gym_id, role")
          .eq("user_id", userData.user.id)
          .eq("gym_id", gymId)
          .single();

      if (
        membershipError ||
        !membership ||
        membership.role !== "owner"
      ) {
        throw new Error("Only the gym owner can update this profile.");
      }

      const { error: updateError } = await supabase
        .from("gyms")
        .update({
          name: profile.name.trim(),
          email: profile.email.trim() || null,
          phone: profile.phone.trim() || null,
          address: profile.address.trim() || null,
        })
        .eq("id", gymId);

      if (updateError) {
        throw updateError;
      }

      setSuccess("Gym profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update gym profile."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#080b12] px-4 py-3 text-white outline-none transition placeholder:text-gray-600 focus:border-blue-500";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080b12] text-white">
        <Loader2 className="animate-spin text-blue-400" size={30} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-4xl">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </button>

        <div className="mb-8 flex items-center gap-4">
          <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4 text-blue-400">
            <Building2 size={28} />
          </div>

          <div>
            <h1 className="text-2xl font-bold md:text-3xl">
              Gym Profile
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage your gym's business information.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <section className="rounded-2xl border border-white/10 bg-[#111722] p-6 md:p-8">
          <div className="mb-7">
            <h2 className="text-lg font-semibold">
              Business Information
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              These details can also be used on your payment receipts.
            </p>
          </div>

          <div className="space-y-6">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Gym Name *
              </label>
              <div className="relative">
                <Building2
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                />
                <input
                  value={profile.name}
                  onChange={(e) =>
                    updateField("name", e.target.value)
                  }
                  disabled={!isOwner}
                  placeholder="Enter gym name"
                  className={`${inputClass} pl-11 disabled:opacity-60`}
                />
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Business Email
                </label>
                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  />
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) =>
                      updateField("email", e.target.value)
                    }
                    disabled={!isOwner}
                    placeholder="gym@example.com"
                    className={`${inputClass} pl-11 disabled:opacity-60`}
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Contact Number
                </label>
                <div className="relative">
                  <Phone
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  />
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(e) =>
                      updateField("phone", e.target.value)
                    }
                    disabled={!isOwner}
                    placeholder="Enter contact number"
                    className={`${inputClass} pl-11 disabled:opacity-60`}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Gym Address
              </label>
              <div className="relative">
                <MapPin
                  size={18}
                  className="absolute left-4 top-4 text-gray-500"
                />
                <textarea
                  value={profile.address}
                  onChange={(e) =>
                    updateField("address", e.target.value)
                  }
                  disabled={!isOwner}
                  rows={4}
                  placeholder="Enter complete gym address"
                  className={`${inputClass} resize-none pl-11 disabled:opacity-60`}
                />
              </div>
            </div>
          </div>

          {!isOwner && (
            <p className="mt-6 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4 text-sm text-yellow-400">
              Only the gym owner can edit business information.
            </p>
          )}

          {isOwner && (
            <div className="mt-8 flex justify-end border-t border-white/10 pt-6">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Save size={18} />
                )}
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}