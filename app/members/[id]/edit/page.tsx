
"use client";

import {
  Suspense,
  useEffect,
  useState,
} from "react";

import type {
  ChangeEvent,
  FormEvent,
} from "react";

import {
  useSearchParams,
  useRouter,
} from "next/navigation";

import {
  ArrowLeft,
  Save,
  Loader2,
  UserRoundPen,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

// ===============================
// TYPES
// ===============================

type MembershipPlan = {
  id: string;
  name: string;
  duration_days: number;
  price: number;
  is_active: boolean;
};

type MemberForm = {
  full_name: string;
  email: string;
  phone: string;
  gender: string;
  date_of_birth: string;
  address: string;
  emergency_contact: string;
  membership_plan: string;
  membership_start: string;
  membership_end: string;
  status: string;
  notes: string;
  plan_id: string;
};

// ===============================
// EMPTY FORM
// ===============================

const emptyForm: MemberForm = {
  full_name: "",
  email: "",
  phone: "",
  gender: "",
  date_of_birth: "",
  address: "",
  emergency_contact: "",
  membership_plan: "Monthly",
  membership_start: "",
  membership_end: "",
  status: "active",
  notes: "",
  plan_id: "",
};

// ===============================
// MEMBERSHIP DURATIONS
// ===============================

const membershipDurations: Record<string, number> = {
  Monthly: 30,
  Quarterly: 90,
  "Half-Yearly": 180,
  Yearly: 365,
};

// ===============================
// DATE FUNCTIONS
// ===============================

function getLocalDate(date: Date): string {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function calculateExpiryDate(
  startDate: string,
  duration: number
): string {
  if (!startDate || !duration) {
    return "";
  }

  const date = new Date(
    `${startDate}T00:00:00`
  );

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  date.setDate(
    date.getDate() + duration - 1
  );

  return getLocalDate(date);
}

// ===============================
// EDIT MEMBER FORM
// ===============================

function EditMemberForm() {
  const router = useRouter();

  const searchParams = useSearchParams();

  const memberId = searchParams.get("id") || "";

  const [form, setForm] = useState<MemberForm>(
    emptyForm
  );

  const [plans, setPlans] = useState<MembershipPlan[]>([]);
const [plansLoading, setPlansLoading] = useState(true);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  // ===============================
  // FETCH MEMBER DETAILS
  // ===============================

  useEffect(() => {
  async function loadPlans() {
    const supabase = createClient();

    const { data, error } = await supabase
      .from("membership_plans")
      .select("id, name, duration_days, price, is_active")
      .order("created_at", { ascending: false });

    if (error) {
      setError("Unable to load membership plans: " + error.message);
      setPlansLoading(false);
      return;
    }

    setPlans(data || []);
    setPlansLoading(false);
  }

  loadPlans();
}, []);

  useEffect(() => {
    let active = true;

    async function fetchMember() {
      if (!memberId) {
        setError("Member ID is missing.");
        setLoading(false);
        return;
      }

      try {
        const supabase = createClient();

        const {
          data: userData,
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !userData.user) {
          router.replace("/login");
          return;
        }

        const {
          data,
          error: fetchError,
        } = await supabase
          .from("members")
          .select("*")
          .eq("id", memberId)
          .eq("is_archived", false)
          .single();

        if (fetchError || !data) {
          throw new Error(
            "Unable to find this member or access is denied."
          );
        }

        if (!active) return;

        setForm({
          full_name: data.full_name || "",
          email: data.email || "",
          phone: data.phone || "",
          gender: data.gender || "",
          date_of_birth: data.date_of_birth || "",
          address: data.address || "",
          emergency_contact:
            data.emergency_contact || "",
          membership_plan:
            data.membership_plan || "Monthly",
          membership_start:
            data.membership_start || "",
          membership_end:
            data.membership_end || "",
          status: data.status || "active",
          notes: data.notes || "",
          plan_id: data.plan_id || "",
        });
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load member details."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchMember();

    return () => {
      active = false;
    };
  }, [memberId, router]);

  // ===============================
  // HANDLE INPUT CHANGES
  // ===============================

  function handleChange(
    e: ChangeEvent<
      HTMLInputElement |
      HTMLSelectElement |
      HTMLTextAreaElement
    >
  ) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // ===============================
  // HANDLE MEMBERSHIP PLAN CHANGE
  // ===============================
function handleMembershipStartChange(startDate: string) {
  setForm((previous) => {
    const selectedPlan = plans.find(
      (plan) => plan.id === previous.plan_id
    );

    return {
      ...previous,
      membership_start: startDate,
      membership_end: selectedPlan
        ? calculateExpiryDate(
            startDate,
            selectedPlan.duration_days
          )
        : previous.membership_end,
    };
  });
}

function handleMembershipPlanChange(planId: string) {
  const selectedPlan = plans.find(
    (plan) => plan.id === planId
  );

  if (!selectedPlan) return;

  setForm((previous) => ({
    ...previous,
    plan_id: selectedPlan.id,
    membership_plan: selectedPlan.name,
    membership_end: previous.membership_start
      ? calculateExpiryDate(
          previous.membership_start,
          selectedPlan.duration_days
        )
      : "",
  }));
}
  // ===============================
  // SAVE MEMBER DETAILS
  // ===============================

  async function handleSave(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setSaving(true);

    setError("");

    setSuccess("");

    try {
      if (!memberId) {
        throw new Error("Member ID is missing.");
      }

      if (!form.full_name.trim()) {
        throw new Error("Full name is required.");
      }

      if (!form.phone.trim()) {
  throw new Error("Phone number is required.");
}

if (!form.membership_start) {
  throw new Error("Membership start date is required.");
}

      if (
        form.membership_start &&
        form.membership_end &&
        form.membership_end < form.membership_start
      ) {
        throw new Error(
          "Expiry date cannot be before the start date."
        );
      }

      const supabase = createClient();

      // Check logged-in user

      const {
        data: userData,
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/login");
        return;
      }

      // Get gym user details

      const {
        data: gymUser,
        error: gymError,
      } = await supabase
        .from("gym_users")
        .select("gym_id, role")
        .eq("user_id", userData.user.id)
        .maybeSingle();

      if (gymError || !gymUser) {
        throw new Error(
          "Your gym account could not be found."
        );
      }

      // Check permission

      if (
        !["owner", "admin"].includes(gymUser.role)
      ) {
        throw new Error(
          "You do not have permission to edit members."
        );
      }

      // Update member

      const {
        error: updateError,
      } = await supabase
        .from("members")
        .update({
          full_name: form.full_name.trim(),

          email: form.email.trim() || null,

          phone: form.phone.trim(),

          gender: form.gender || null,

          date_of_birth:
            form.date_of_birth || null,

          address: form.address.trim() || null,

          emergency_contact:
            form.emergency_contact.trim() || null,

            plan_id: form.plan_id || null,
          membership_plan:
            form.membership_plan,

          membership_start: form.membership_start,

          membership_end:
            form.membership_end || null,

          status: form.status,

          notes: form.notes.trim() || null,

          updated_at: new Date().toISOString(),
        })
        .eq("id", memberId)
        .eq("gym_id", gymUser.gym_id);

      if (updateError) {
        throw new Error(updateError.message);
      }

      setSuccess(
        "Member details updated successfully!"
      );

      setTimeout(() => {
        router.push("/members");
        router.refresh();
      }, 800);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update member."
      );
    } finally {
      setSaving(false);
    }
  }

  // ===============================
  // STYLING
  // ===============================

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500";

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-300";

  // ===============================
  // LOADING SCREEN
  // ===============================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-400">
        <Loader2
          className="mr-3 animate-spin"
          size={22}
        />

        Loading member details...
      </main>
    );
  }

  // ===============================
  // ERROR SCREEN
  // ===============================

  if (error && !form.full_name) {
    return (
      <main className="min-h-screen bg-[#080b12] p-8 text-white">

        <div className="mx-auto max-w-xl rounded-2xl border border-red-500/20 bg-[#111722] p-8 text-center">

          <p className="text-red-400">
            {error}
          </p>

          <button
            onClick={() => router.push("/members")}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-3"
          >
            Back to Members
          </button>

        </div>

      </main>
    );
  }

  // ===============================
  // MAIN PAGE
  // ===============================

  return (
    <main className="min-h-screen bg-[#080b12] p-5 text-white md:p-8">

      <div className="mx-auto max-w-4xl">

        {/* BACK BUTTON */}

        <button
          onClick={() => router.push("/members")}
          className="mb-6 flex items-center gap-2 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={17} />

          Back to Members
        </button>

        {/* PAGE HEADER */}

        <div className="mb-8 flex items-center gap-4">

          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <UserRoundPen size={26} />
          </div>

          <div>

            <h1 className="text-2xl font-bold md:text-3xl">
              Edit Member
            </h1>

            <p className="mt-1 text-sm text-gray-400">
              Update member information and membership details.
            </p>

          </div>

        </div>

        {/* FORM */}

        <form
          onSubmit={handleSave}
          className="space-y-8 rounded-2xl border border-white/10 bg-[#111722] p-5 md:p-8"
        >

          {/* PERSONAL INFORMATION */}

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
                  className={inputClass}
                />

              </div>

              <div>

                <label className={labelClass}>
                  Email
                </label>

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className={inputClass}
                />

              </div>

              <div>

                <label className={labelClass}>
                  Phone
                </label>

                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  className={inputClass}
                />

              </div>

              <div>

                <label className={labelClass}>
                  Gender
                </label>

                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className={inputClass}
                >

                  <option value="">
                    Select gender
                  </option>

                  <option value="Male">
                    Male
                  </option>

                  <option value="Female">
                    Female
                  </option>

                  <option value="Other">
                    Other
                  </option>

                </select>

              </div>

              <div>

                <label className={labelClass}>
                  Date of Birth
                </label>

                <input
                  type="date"
                  name="date_of_birth"
                  value={form.date_of_birth}
                  onChange={handleChange}
                  className={inputClass}
                />

              </div>

              <div className="md:col-span-2">

                <label className={labelClass}>
                  Address
                </label>

                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  rows={3}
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
                  className={inputClass}
                />

              </div>

            </div>

          </section>

          <div className="border-t border-white/10" />

          {/* MEMBERSHIP INFORMATION */}

          <section>

            <h2 className="mb-5 text-lg font-semibold">
              Membership Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">

              <div>

                <label className={labelClass}>
                  Membership Plan
                </label>

                <select
                name="membership_plan"
              value={form.plan_id}
               onChange={(e) =>
              handleMembershipPlanChange(e.target.value)
   }
               disabled={plansLoading}
              className={inputClass}
>
  <option value="">
    {plansLoading ? "Loading plans..." : "Select Membership Plan"}
  </option>

  {plans.map((plan) => (
    <option key={plan.id} value={plan.id}>
      {plan.name} — ₹
      {Number(plan.price).toLocaleString("en-IN")} (
      {plan.duration_days} days)
      {!plan.is_active ? " — Inactive" : ""}
    </option>
  ))}
</select>

              </div>

              <div>

                <label className={labelClass}>
                  Membership Status
                </label>

                <select
                  name="status"
                  disabled={true}
                  value={form.status}
                  onChange={handleChange}
                  className={inputClass}
                >

                  <option value="active">
                    Active
                  </option>

                  <option value="expired">
                    Expired
                  </option>

                  <option value="inactive">
                    Inactive
                  </option>

                  <option value="frozen">
                    Frozen
                  </option>

                </select>

              </div>

              <div>

                <label className={labelClass}>
                  Start Date
                </label>

                <input
                  type="date"
                  name="membership_start"
                  disabled={true}
                  value={form.membership_start}
                  onChange={(e) =>
                    handleMembershipStartChange(
                      e.target.value
                    )
                  }
                  className={inputClass}
                />

              </div>

              <div>

                <label className={labelClass}>
                  Expiry Date
                </label>

                <input
                  type="date"
                  name="membership_end"
                  disabled={true}
                  value={form.membership_end}
                  onChange={handleChange}
                  className={inputClass}
                />

              </div>

            </div>

          </section>

          <div className="border-t border-white/10" />

          {/* ADDITIONAL INFORMATION */}

          <section>

            <h2 className="mb-5 text-lg font-semibold">
              Additional Information
            </h2>

            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={4}
              placeholder="Additional notes..."
              className={inputClass}
            />

          </section>

          {/* ERROR MESSAGE */}

          {error && (

            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
              {error}
            </div>

          )}

          {/* SUCCESS MESSAGE */}

          {success && (

            <div className="rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
              {success}
            </div>

          )}

          {/* BUTTONS */}

          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:justify-end">

            <button
              type="button"
              onClick={() => router.push("/members")}
              className="rounded-xl border border-white/10 px-6 py-3 text-sm text-gray-300 hover:bg-white/5"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold hover:bg-blue-500 disabled:opacity-50"
            >

              {saving ? (

                <>
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />

                  Saving...

                </>

              ) : (

                <>
                  <Save size={18} />

                  Save Changes
                </>

              )}

            </button>

          </div>

        </form>

      </div>

    </main>
  );
}

// ===============================
// MAIN PAGE WITH SUSPENSE
// ===============================

export default function EditMemberPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-400">
          Loading edit page...
        </main>
      }
    >
      <EditMemberForm />
    </Suspense>
  );
}
