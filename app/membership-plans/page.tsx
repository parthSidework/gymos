"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  X,
  CheckCircle2,
  Clock,
  IndianRupee,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type MembershipPlan = {
  id: string;
  gym_id: string;
  name: string;
  duration_days: number;
  price: number;
  description: string | null;
  is_active: boolean;
  created_at: string;
};

const initialForm = {
  name: "",
  duration_days: "30",
  price: "",
  description: "",
};

export default function MembershipPlansPage() {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [gymId, setGymId] = useState("");
  const [userRole, setUserRole] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditingPlan] =
    useState<MembershipPlan | null>(null);

  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const supabase = createClient();

  useEffect(() => {
    initializePage();
  }, []);

  async function initializePage() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      window.location.href = "/login";
      return;
    }

    const { data: gymUser, error: gymError } = await supabase
      .from("gym_users")
      .select("gym_id, role")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();

    if (gymError || !gymUser) {
      setError("Unable to find your gym account.");
      setLoading(false);
      return;
    }

    setGymId(gymUser.gym_id);
    setUserRole(gymUser.role);

    await fetchPlans(gymUser.gym_id);

    setLoading(false);
  }

  async function fetchPlans(currentGymId: string) {
    const { data, error } = await supabase
      .from("membership_plans")
      .select("*")
      .eq("gym_id", currentGymId)
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      return;
    }

    setPlans(data || []);
  }

  function openCreateForm() {
    setEditingPlan(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(plan: MembershipPlan) {
    setEditingPlan(plan);

    setForm({
      name: plan.name,
      duration_days: String(plan.duration_days),
      price: String(plan.price),
      description: plan.description || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!["owner", "admin"].includes(userRole)) {
      setError("Only gym owners and admins can manage plans.");
      return;
    }

    const duration = Number(form.duration_days);
    const price = Number(form.price);

    if (!form.name.trim()) {
      setError("Please enter a plan name.");
      return;
    }

    if (!Number.isInteger(duration) || duration <= 0) {
      setError("Please enter a valid duration in days.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setError("Please enter a valid price.");
      return;
    }

    setSaving(true);

    const planData = {
      name: form.name.trim(),
      duration_days: duration,
      price,
      description: form.description.trim() || null,
    };

    if (editingPlan) {
      const { error } = await supabase
        .from("membership_plans")
        .update(planData)
        .eq("id", editingPlan.id)
        .eq("gym_id", gymId);

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }

      setSuccess("Membership plan updated successfully.");
    } else {
      const { error } = await supabase
        .from("membership_plans")
        .insert({
          ...planData,
          gym_id: gymId,
        });

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }

      setSuccess("Membership plan created successfully.");
    }

    await fetchPlans(gymId);

    setSaving(false);
    setShowForm(false);
    setForm(initialForm);
    setEditingPlan(null);
  }

  async function togglePlan(plan: MembershipPlan) {
    if (!["owner", "admin"].includes(userRole)) {
      setError("You don't have permission to manage plans.");
      return;
    }

    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("membership_plans")
      .update({ is_active: !plan.is_active })
      .eq("id", plan.id)
      .eq("gym_id", gymId);

    if (error) {
      setError(error.message);
      return;
    }

    setSuccess(
      plan.is_active
        ? "Plan deactivated successfully."
        : "Plan activated successfully."
    );

    await fetchPlans(gymId);
  }

  const activePlans = plans.filter((plan) => plan.is_active).length;
  const inactivePlans = plans.length - activePlans;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090d14] p-8 text-gray-400">
        Loading membership plans...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#090d14] p-5 text-white md:p-8">

      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">
            Membership Plans
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Create and manage your gym membership packages.
          </p>
        </div>

        {["owner", "admin"].includes(userRole) && (
          <button
            onClick={openCreateForm}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-500"
          >
            <Plus size={18} />
            Create Plan
          </button>
        )}
      </div>

      {/* Notifications */}
      {error && (
        <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
          {success}
        </div>
      )}

      {/* Statistics */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
          <p className="text-sm text-gray-400">Total Plans</p>
          <h2 className="mt-2 text-3xl font-bold">{plans.length}</h2>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
          <p className="text-sm text-gray-400">Active Plans</p>
          <h2 className="mt-2 text-3xl font-bold text-green-400">
            {activePlans}
          </h2>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111722] p-5">
          <p className="text-sm text-gray-400">Inactive Plans</p>
          <h2 className="mt-2 text-3xl font-bold text-gray-400">
            {inactivePlans}
          </h2>
        </div>

      </div>

      {/* Plans */}
      {plans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#111722] p-12 text-center">
          <IndianRupee className="mx-auto mb-4 text-blue-400" size={36} />

          <h3 className="text-lg font-semibold">
            No Membership Plans Yet
          </h3>

          <p className="mt-2 text-sm text-gray-400">
            Create your first membership plan to get started.
          </p>

          {["owner", "admin"].includes(userRole) && (
            <button
              onClick={openCreateForm}
              className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500"
            >
              Create Your First Plan
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

          {plans.map((plan) => (
            <div
              key={plan.id}
              className="rounded-2xl border border-white/10 bg-[#111722] p-6 transition hover:border-blue-500/40"
            >
              <div className="mb-5 flex items-start justify-between">

                <div>
                  <h3 className="text-xl font-bold">
                    {plan.name}
                  </h3>

                  <span
                    className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-medium ${
                      plan.is_active
                        ? "bg-green-500/10 text-green-400"
                        : "bg-gray-500/10 text-gray-400"
                    }`}
                  >
                    {plan.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="rounded-xl bg-blue-500/10 p-3">
                  <IndianRupee className="text-blue-400" size={22} />
                </div>

              </div>

              <div className="mb-5">
                <p className="text-3xl font-bold">
                  ₹{Number(plan.price).toLocaleString("en-IN")}
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  {plan.duration_days} days
                </p>
              </div>

              <p className="mb-6 min-h-10 text-sm text-gray-400">
                {plan.description || "No description provided."}
              </p>

              {["owner", "admin"].includes(userRole) && (
                <div className="flex gap-3 border-t border-white/10 pt-4">

                  <button
                    onClick={() => openEditForm(plan)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 py-2.5 text-sm text-gray-300 hover:bg-white/5"
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    onClick={() => togglePlan(plan)}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm ${
                      plan.is_active
                        ? "bg-red-500/10 text-red-400 hover:bg-red-500/20"
                        : "bg-green-500/10 text-green-400 hover:bg-green-500/20"
                    }`}
                  >
                    {plan.is_active ? (
                      <>
                        <X size={15} />
                        Deactivate
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={15} />
                        Activate
                      </>
                    )}
                  </button>

                </div>
              )}
            </div>
          ))}

        </div>
      )}

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">

          <div className="my-auto w-full max-w-lg rounded-2xl border border-white/10 bg-[#111722] p-6">

            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingPlan ? "Edit Membership Plan" : "Create Membership Plan"}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Plan Name
                </label>

                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g. Premium Monthly"
                  className="w-full rounded-xl border border-white/10 bg-[#090d14] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Duration (Days)
                </label>

                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={form.duration_days}
                  onChange={(e) =>
                    setForm({ ...form, duration_days: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#090d14] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Price (INR)
                </label>

                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) =>
                    setForm({ ...form, price: e.target.value })
                  }
                  placeholder="999"
                  className="w-full rounded-xl border border-white/10 bg-[#090d14] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Description
                </label>

                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe what this plan includes..."
                  className="w-full resize-none rounded-xl border border-white/10 bg-[#090d14] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {error && (
                <p className="text-sm text-red-400">{error}</p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold hover:bg-blue-500 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Saving...
                  </>
                ) : editingPlan ? (
                  "Save Changes"
                ) : (
                  "Create Membership Plan"
                )}
              </button>

            </form>
          </div>
        </div>
      )}

    </main>
  );
}