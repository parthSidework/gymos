"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, UserPlus, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type MembershipPlan = {
  id: string;
  name: string;
  duration_days: number;
  price: number;
  description: string | null;
  is_active: boolean;
};

function getLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function calculateExpiryDate(startDate: string, duration: number) {
  if (!startDate) return "";

  const date = new Date(`${startDate}T00:00:00`);

  // The starting date counts as day one.
  date.setDate(date.getDate() + duration - 1);

  return getLocalDate(date);
}

export default function NewMemberPage() {
  const router = useRouter();

  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadMembershipPlans() {
  setPlansLoading(true);

  const supabase = createClient();

  const { data, error } = await supabase
    .from("membership_plans")
    .select("id, name, duration_days, price, description, is_active")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    setError("Unable to load membership plans: " + error.message);
    setPlansLoading(false);
    return;
  }

  setPlans(data || []);
  setPlansLoading(false);
}

function handlePlanChange(planId: string) {
  const selectedPlan = plans.find((plan) => plan.id === planId);

  if (!selectedPlan) return;

  setForm((previousForm) => ({
    ...previousForm,
    plan_id: selectedPlan.id,
    membership_plan: selectedPlan.name,
    membership_end: calculateExpiryDate(
      previousForm.membership_start,
      selectedPlan.duration_days
    ),
  }));
}

function handleMembershipStartChange(startDate: string) {
  setForm((previousForm) => {
    const selectedPlan = plans.find(
      (plan) => plan.id === previousForm.plan_id
    );

    return {
      ...previousForm,
      membership_start: startDate,
      membership_end: selectedPlan
        ? calculateExpiryDate(startDate, selectedPlan.duration_days)
        : "",
    };
  });
}
  const [form, setForm] = useState({
  full_name: "",
  email: "",
  phone: "",
  gender: "",
  date_of_birth: "",
  address: "",
  emergency_contact: "",
  membership_plan: "",
  plan_id: "",
  membership_start: "",
  membership_end: "",
  notes: "",
});

const [plans, setPlans] = useState<MembershipPlan[]>([]);
const [plansLoading, setPlansLoading] = useState(true);

useEffect(() => {
  if (!form.membership_start || !form.plan_id) {
    return;
  }

  const selectedPlan = plans.find(
    (plan) => String(plan.id) === String(form.plan_id)
  );

  if (!selectedPlan) {
    return;
  }

  const calculatedExpiry = calculateExpiryDate(
    form.membership_start,
    Number(selectedPlan.duration_days)
  );

  setForm((previousForm) => {
    if (previousForm.membership_end === calculatedExpiry) {
      return previousForm;
    }

    return {
      ...previousForm,
      membership_end: calculatedExpiry,
    };
  });
}, [form.membership_start, form.plan_id, plans]);

  useEffect(() => {
  const today = getLocalDate(new Date());

  setForm((previousForm) => ({
    ...previousForm,
    membership_start: today,
  }));

  loadMembershipPlans();
}, []);
  const handleChange = (
  e: React.ChangeEvent<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >
) => {
  const { name, value } = e.target;

  setForm((prev) => {
    const updated = {
      ...prev,
      [name]: value,
    };

    // Recalculate expiry when membership start date changes
    if (name === "membership_start" && prev.plan_id) {
      const selectedPlan = plans.find(
        (plan) => plan.id === prev.plan_id
      );

      if (selectedPlan) {
        updated.membership_end = calculateExpiryDate(
          value,
          selectedPlan.duration_days
        );
      }
    }

    return updated;
  });
};

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();

    try {
      // 1. Verify logged-in user
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/login");
        return;
      }

      // 2. Get this user's gym association
      const { data: gymUser, error: gymError } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", userData.user.id)
        .maybeSingle();

      if (gymError || !gymUser) {
        throw new Error("Your gym account could not be found.");
      }

      // 3. Check permission
      if (!["owner", "admin"].includes(gymUser.role)) {
        throw new Error(
          "You do not have permission to register members."
        );
      }

      // 4. Validate dates
      if (
        form.membership_end &&
        form.membership_end < form.membership_start
      ) {
        throw new Error(
          "Membership expiry date cannot be before the start date."
        );
      }

      // 5. Insert member into Supabase
      const { error: insertError } = await supabase
        .from("members")
        .insert({
          gym_id: gymUser.gym_id,
          full_name: form.full_name.trim(),
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          gender: form.gender || null,
          date_of_birth: form.date_of_birth || null,
          address: form.address.trim() || null,
          emergency_contact: form.emergency_contact.trim() || null,
          plan_id: form.plan_id,
          membership_plan: form.membership_plan,
          membership_start: form.membership_start || null,
          membership_end: form.membership_end || null,
          status: "active",
          notes: form.notes.trim() || null,
        });

      if (insertError) {
        throw new Error(insertError.message);
      }

      // 6. Return to member directory
      router.push("/members");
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

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500";

  const labelClass = "mb-2 block text-sm font-medium text-gray-300";

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">
      <div className="mx-auto max-w-4xl">

        <button
          onClick={() => router.push("/members")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Members
        </button>

        <div className="mb-8 flex items-center gap-4">
          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <UserPlus size={26} />
          </div>

          <div>
            <h1 className="text-2xl font-bold md:text-3xl">
              Add New Member
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Register a new member to your gym.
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
                <label className={labelClass}>
                  Full Name *
                </label>
                <input
                  required
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="Enter member's full name"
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
                  placeholder="member@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Gender</label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Date of Birth</label>
                <input
                  type="date"
                  name="date_of_birth"
                  value={form.date_of_birth}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>Address</label>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Enter residential address"
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>
                  Emergency Contact
                </label>
                <input
                  name="emergency_contact"
                  value={form.emergency_contact}
                  onChange={handleChange}
                  placeholder="Emergency contact number"
                  className={inputClass}
                />
              </div>

            </div>
          </section>

          <div className="border-t border-white/10" />

          {/* Membership Information */}
          <section>
            <h2 className="mb-5 text-lg font-semibold">
              Membership Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">

              <div>
  <label className={labelClass}>
    Membership Plan *
  </label>

  <select
    required
    name="plan_id"
    value={form.plan_id}
    onChange={(e) => handlePlanChange(e.target.value)}
    disabled={plansLoading || plans.length === 0}
    className={inputClass}
  >
    <option value="">
      {plansLoading
        ? "Loading plans..."
        : plans.length === 0
          ? "No active plans available"
          : "Select Membership Plan"}
    </option>

    {plans.map((plan) => (
      <option key={plan.id} value={plan.id}>
        {plan.name} — ₹
        {Number(plan.price).toLocaleString("en-IN")} (
        {plan.duration_days} days)
      </option>
    ))}
  </select>

  {plans.length === 0 && !plansLoading && (
    <p className="mt-2 text-xs text-yellow-400">
      Create an active membership plan before registering a member.
    </p>
  )}
</div>

              <div>
                <label className={labelClass}>
                  Membership Start Date *
                </label>
                <input
                  required
                  type="date"
                  name="membership_start"
                  value={form.membership_start}
                  onChange={(e) =>
  handleMembershipStartChange(e.target.value)
}
                  className={inputClass}
                />
              </div>

              <div>
  <label className={labelClass}>
    Membership Expiry Date
  </label>

  <input
    type="date"
    name="membership_end"
    value={form.membership_end}
    readOnly
    className={`${inputClass} cursor-not-allowed opacity-70`}
  />

  <p className="mt-2 text-xs text-gray-500">
    Automatically calculated using the selected membership plan.
  </p>
</div>

            </div>
          </section>

          <div className="border-t border-white/10" />

          {/* Additional Notes */}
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
              placeholder="Add any additional information..."
              className={inputClass}
            />
          </section>

          {/* Error */}
          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:justify-end">

            <button
              type="button"
              onClick={() => router.push("/members")}
              className="rounded-xl border border-white/10 px-6 py-3 text-sm font-medium text-gray-300 hover:bg-white/5"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold transition hover:bg-blue-500 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Registering...
                </>
              ) : (
                <>
                  <UserPlus size={18} />
                  Register Member
                </>
              )}
            </button>

          </div>
        </form>
      </div>
    </main>
  );
}