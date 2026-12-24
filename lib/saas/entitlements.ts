import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

export type SaaSFeature =
  | "ai_assistant"
  | "attendance_qr"
  | "priority_support"
  | "business_analytics"
  | "payment_management";

export type SaaSResource = "members" | "trainers" | "staff";
export type SaaSFeatureLevel = "limited" | "basic" | "advanced";

export type SubscriptionAccessStatus =
  | "grandfathered"
  | "trialing"
  | "active"
  | "past_due"
  | "paused"
  | "expired"
  | "cancelled"
  | "billing_disabled";

export type GymEntitlements = {
  gymId: string;
  billingEnabled: boolean;
  grandfathered: boolean;
  subscriptionStatus: SubscriptionAccessStatus;
  readOnly: boolean;
  accessAllowed: boolean;
  plan: {
    id: string | null;
    name: string | null;
    slug: string | null;
  };
  limits: Record<SaaSResource, number>;
  features: Record<SaaSFeature, boolean | string>;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  gracePeriodEndsAt: string | null;
};

export type ResourceUsage = Record<SaaSResource, number>;

const UNLIMITED_LIMITS: Record<SaaSResource, number> = {
  members: -1,
  trainers: -1,
  staff: -1,
};

const ALL_FEATURES: Record<SaaSFeature, boolean | string> = {
  ai_assistant: "advanced",
  attendance_qr: true,
  priority_support: true,
  business_analytics: "advanced",
  payment_management: true,
};

const NO_FEATURES: Record<SaaSFeature, boolean | string> = {
  ai_assistant: false,
  attendance_qr: false,
  priority_support: false,
  business_analytics: false,
  payment_management: false,
};

const RESOURCE_KEYS: SaaSResource[] = [
  "members",
  "trainers",
  "staff",
];

function isObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function readLimit(
  limits: unknown,
  resource: SaaSResource
): number {
  if (!isObject(limits)) return 0;

  const value = limits[resource];

  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < -1
  ) {
    return 0;
  }

  return value;
}

function readFeature(
  features: unknown,
  feature: SaaSFeature
): boolean | string {
  if (!isObject(features)) return false;

  const value = features[feature];

  if (typeof value === "boolean" || typeof value === "string") {
    return value;
  }

  return false;
}

function emptyEntitlements(
  gymId: string,
  billingEnabled: boolean,
  status: SubscriptionAccessStatus
): GymEntitlements {
  return {
    gymId,
    billingEnabled,
    grandfathered: false,
    subscriptionStatus: status,
    readOnly: true,
    accessAllowed: false,
    plan: {
      id: null,
      name: null,
      slug: null,
    },
    limits: {
      members: 0,
      trainers: 0,
      staff: 0,
    },
    features: { ...NO_FEATURES },
    trialEndsAt: null,
    currentPeriodEnd: null,
    gracePeriodEndsAt: null,
  };
}

export async function getGymEntitlements(
  gymId: string
): Promise<GymEntitlements> {
  if (!gymId) {
    throw new Error("A valid gym ID is required.");
  }

  // M10 SaaS tables are not yet included in generated Supabase types.
const supabase = getSupabaseAdmin() as any;

  const { data: settings, error: settingsError } = await supabase
    .from("saas_billing_settings")
    .select("billing_enabled")
    .eq("singleton_id", 1)
    .maybeSingle();

  if (settingsError) {
    console.error(
      "GymOS billing settings lookup failed:",
      settingsError.message
    );
    throw new Error("Unable to verify GymOS billing settings.");
  }

  const billingEnabled = settings?.billing_enabled === true;

  // Existing functionality remains unrestricted until billing is enabled.
  if (!billingEnabled) {
    return {
      gymId,
      billingEnabled: false,
      grandfathered: true,
      subscriptionStatus: "billing_disabled",
      readOnly: false,
      accessAllowed: true,
      plan: { id: null, name: null, slug: null },
      limits: { ...UNLIMITED_LIMITS },
      features: { ...ALL_FEATURES },
      trialEndsAt: null,
      currentPeriodEnd: null,
      gracePeriodEndsAt: null,
    };
  }

  const { data: subscription, error: subscriptionError } = await supabase
  .from("gym_subscriptions")
  .select(
    "id, plan_id, status, trial_ends_at, current_period_end, grace_period_ends_at, created_at"
  )
  .eq("gym_id", gymId)
  .order("created_at", { ascending: false })
  .limit(1)
  .maybeSingle();

  if (subscriptionError) {
    console.error(
      "GymOS subscription lookup failed:",
      subscriptionError.message
    );
    throw new Error("Unable to verify gym subscription.");
  }

  // Gyms without a SaaS subscription are grandfathered.
  if (!subscription) {
    return {
      gymId,
      billingEnabled: true,
      grandfathered: true,
      subscriptionStatus: "grandfathered",
      readOnly: false,
      accessAllowed: true,
      plan: { id: null, name: null, slug: null },
      limits: { ...UNLIMITED_LIMITS },
      features: { ...ALL_FEATURES },
      trialEndsAt: null,
      currentPeriodEnd: null,
      gracePeriodEndsAt: null,
    };
  }

  const status = subscription.status as SubscriptionAccessStatus;
  const now = Date.now();

  const trialEndsAt = subscription.trial_ends_at;
  const currentPeriodEnd = subscription.current_period_end;
  const gracePeriodEndsAt = subscription.grace_period_ends_at;

  let accessAllowed = false;
  let readOnly = true;

  if (status === "trialing") {
    accessAllowed =
      !!trialEndsAt && new Date(trialEndsAt).getTime() > now;
    readOnly = !accessAllowed;
  } else if (status === "active") {
    accessAllowed =
      !!currentPeriodEnd &&
      new Date(currentPeriodEnd).getTime() +
        7 * 24 * 60 * 60 * 1000 >
        now;
    readOnly = !accessAllowed;
  } else if (status === "past_due") {
    const graceEnd =
      gracePeriodEndsAt ||
      (currentPeriodEnd
        ? new Date(
            new Date(currentPeriodEnd).getTime() +
              7 * 24 * 60 * 60 * 1000
          ).toISOString()
        : null);

    accessAllowed = !!graceEnd && new Date(graceEnd).getTime() > now;
    readOnly = !accessAllowed;
  } else if (status === "paused") {
    accessAllowed = true;
    readOnly = true;
  }

  const { data: plan, error: planError } = await supabase
    .from("saas_plans")
    .select("id, name, slug, limits, features")
    .eq("id", subscription.plan_id)
    .maybeSingle();

  if (planError || !plan) {
    console.error(
      "GymOS subscription plan lookup failed:",
      planError?.message || "Plan not found."
    );
    throw new Error("Unable to verify the gym subscription plan.");
  }

  const limits = Object.fromEntries(
    RESOURCE_KEYS.map((resource) => [
      resource,
      readLimit(plan.limits, resource),
    ])
  ) as Record<SaaSResource, number>;

  const features = Object.fromEntries(
    Object.keys(ALL_FEATURES).map((key) => [
      key,
      readFeature(plan.features, key as SaaSFeature),
    ])
  ) as Record<SaaSFeature, boolean | string>;

  // Expired access and paused access do not receive premium features.
  if (!accessAllowed || readOnly) {
    Object.assign(features, NO_FEATURES);
  }

  return {
    gymId,
    billingEnabled: true,
    grandfathered: false,
    subscriptionStatus: status,
    readOnly,
    accessAllowed,
    plan: {
      id: plan.id,
      name: plan.name,
      slug: plan.slug,
    },
    limits,
    features,
    trialEndsAt,
    currentPeriodEnd,
    gracePeriodEndsAt,
  };
}

export async function checkFeatureAccess(
  gymId: string,
  feature: SaaSFeature
): Promise<{
  allowed: boolean;
  level: boolean | string;
  readOnly: boolean;
  status: SubscriptionAccessStatus;
}> {
  const entitlements = await getGymEntitlements(gymId);
  const level = entitlements.features[feature];

  return {
    allowed:
      entitlements.accessAllowed &&
      !entitlements.readOnly &&
      level !== false,
    level,
    readOnly: entitlements.readOnly,
    status: entitlements.subscriptionStatus,
  };
}
export async function checkFeatureLevel(
  gymId: string,
  feature: "ai_assistant" | "business_analytics",
  requiredLevel: "basic" | "advanced"
): Promise<{
  allowed: boolean;
  level: boolean | string;
  readOnly: boolean;
  status: SubscriptionAccessStatus;
}> {
  const entitlements = await getGymEntitlements(gymId);
  const level = entitlements.features[feature];

  const hasRequiredLevel =
    requiredLevel === "basic"
      ? level === "basic" || level === "advanced"
      : level === "advanced";

  return {
    allowed:
      entitlements.accessAllowed &&
      !entitlements.readOnly &&
      hasRequiredLevel,
    level,
    readOnly: entitlements.readOnly,
    status: entitlements.subscriptionStatus,
  };
}

export async function checkResourceLimit(
  gymId: string,
  resource: SaaSResource
): Promise<{
  allowed: boolean;
  limit: number;
  usage: number;
  remaining: number | null;
  readOnly: boolean;
  status: SubscriptionAccessStatus;
}> {
  const [entitlements, usage] = await Promise.all([
    getGymEntitlements(gymId),
    getResourceUsage(gymId),
  ]);

  const limit = entitlements.limits[resource];
  const currentUsage = usage[resource];

  const allowed =
    entitlements.accessAllowed &&
    !entitlements.readOnly &&
    (limit === -1 || currentUsage < limit);

  return {
    allowed,
    limit,
    usage: currentUsage,
    remaining:
      limit === -1 ? null : Math.max(0, limit - currentUsage),
    readOnly: entitlements.readOnly,
    status: entitlements.subscriptionStatus,
  };
}

export async function getResourceUsage(
  gymId: string
): Promise<ResourceUsage> {
  if (!gymId) {
    throw new Error("A valid gym ID is required.");
  }

  // M10 SaaS tables are not yet included in generated Supabase types.
const supabase = getSupabaseAdmin() as any;

  const [members, trainers, staff] = await Promise.all([
    supabase
      .from("members")
      .select("id", { count: "exact", head: true })
      .eq("gym_id", gymId)
      .eq("is_archived", false),

    supabase
      .from("trainers")
      .select("id", { count: "exact", head: true })
      .eq("gym_id", gymId),

    supabase
      .from("gym_users")
      .select("id", { count: "exact", head: true })
      .eq("gym_id", gymId)
      .eq("role", "staff"),
  ]);

  const errors = [members.error, trainers.error, staff.error];

  if (errors.some(Boolean)) {
    console.error(
      "GymOS resource usage lookup failed:",
      errors.filter(Boolean).map((error) => error?.message)
    );
    throw new Error("Unable to verify gym resource usage.");
  }

  return {
    members: members.count ?? 0,
    trainers: trainers.count ?? 0,
    staff: staff.count ?? 0,
  };
}