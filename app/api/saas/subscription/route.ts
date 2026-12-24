import { NextResponse, connection } from "next/server";

import { getAuthenticatedGymContext } from "@/lib/ai/auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type SubscriptionRecord = {
  id: string;
  gym_id: string;
  plan_id: string;
  status: string;
  billing_interval: string;
  trial_starts_at: string | null;
  trial_ends_at: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  grace_period_ends_at: string | null;
  cancel_at_period_end: boolean;
  cancelled_at: string | null;
  razorpay_subscription_id: string | null;
  started_at: string | null;
  ended_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};
function noStoreJson(
  body: unknown,
  init?: ResponseInit
) {
  const headers = new Headers(init?.headers);

  headers.set(
    "Cache-Control",
    "private, no-store, no-cache, max-age=0, must-revalidate"
  );
  headers.set("Pragma", "no-cache");
  headers.set("Expires", "0");

  return NextResponse.json(body, {
    ...init,
    headers,
  });
}

export async function GET() {
  await connection();

  // 1. Authenticate gym owner/admin.
  const auth = await getAuthenticatedGymContext(["owner", "admin"]);

  if (!auth.success) {
    return noStoreJson(
      { error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    const gymId = auth.context.gymId;

    // 2. Retrieve the current subscription.
    const { data: subscriptionData, error: subscriptionError } = await supabase
      .from("gym_subscriptions")
      .select("*")
      .eq("gym_id", gymId)
      .in("status", ["trialing", "active", "past_due", "paused"])
      .maybeSingle();

    if (subscriptionError) {
      console.error(
        "SAAS SUBSCRIPTION FETCH ERROR:",
        subscriptionError.message
      );

      return noStoreJson(
        { error: "Unable to retrieve subscription information." },
        { status: 500 }
      );
    }
    const subscription: SubscriptionRecord | null =
  subscriptionData as unknown as SubscriptionRecord | null;

    // 3. Retrieve subscription history.
    const { data: subscriptionHistory, error: historyError } =
      await supabase
        .from("gym_subscriptions")
        .select(
          "id, plan_id, status, billing_interval, trial_starts_at, trial_ends_at, current_period_start, current_period_end, started_at, ended_at, cancelled_at, created_at"
        )
        .eq("gym_id", gymId)
        .order("created_at", { ascending: false });

    if (historyError) {
      console.error(
        "SAAS SUBSCRIPTION HISTORY ERROR:",
        historyError.message
      );

      return noStoreJson(
        { error: "Unable to retrieve subscription history." },
        { status: 500 }
      );
    }
    const { data: subscriptionEvents, error: eventsError } = await supabase
  .from("saas_subscription_events")
  .select(`
    id,
    subscription_id,
    event_type,
    previous_status,
    new_status,
    previous_plan_id,
    new_plan_id,
    description,
    metadata,
    source,
    created_at
  `)
  .eq("gym_id", gymId)
  .order("created_at", { ascending: false })
  .limit(100);

if (eventsError) {
  return noStoreJson(
    { error: "Unable to retrieve subscription events." },
    { status: 500 }
  );
}

    // 4. Retrieve the current plan.
    let currentPlan = null;

    if (subscription) {
      const { data: plan, error: planError } = await supabase
        .from("saas_plans")
        .select("*")
        .eq("id", subscription.plan_id)
        .maybeSingle();

      if (planError) {
        console.error("SAAS PLAN FETCH ERROR:", planError.message);

        return noStoreJson(
          { error: "Unable to retrieve subscription plan." },
          { status: 500 }
        );
      }

      currentPlan = plan;
    }

    // 5. Retrieve invoices.
    const { data: invoices, error: invoiceError } = await supabase
      .from("saas_invoices")
      .select(
        "id, invoice_number, status, currency, subtotal_paise, tax_paise, total_paise, billing_period_start, billing_period_end, issued_at, due_at, paid_at, invoice_pdf_url, created_at"
      )
      .eq("gym_id", gymId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (invoiceError) {
      console.error("SAAS INVOICE FETCH ERROR:", invoiceError.message);

      return noStoreJson(
        { error: "Unable to retrieve billing history." },
        { status: 500 }
      );
    }
    const { data: transactions, error: transactionError } = await supabase
  .from("saas_payment_transactions")
  .select(`
    id,
    invoice_id,
    amount_paise,
    currency,
    status,
    payment_method,
    failure_code,
    failure_description,
    paid_at,
    refunded_at,
    created_at
  `)
  .eq("gym_id", gymId)
  .order("created_at", { ascending: false })
  .limit(50);

if (transactionError) {
  console.error(
    "SAAS PAYMENT TRANSACTIONS ERROR:",
    transactionError.message
  );

 return noStoreJson(
    { error: "Unable to retrieve payment transactions." },
    { status: 500 }
  );
}

    // 6. Calculate trial countdown.
    const now = Date.now();

    let trialDaysRemaining: number | null = null;

    if (
      subscription?.status === "trialing" &&
      subscription.trial_ends_at
    ) {
      const remaining =
        new Date(subscription.trial_ends_at).getTime() - now;

      trialDaysRemaining = Math.max(
        0,
        Math.ceil(remaining / (1000 * 60 * 60 * 24))
      );
    }

    // 7. Return subscription information.
return noStoreJson(
  {
    success: true,

    subscription: subscription
      ? {
          ...subscription,
          trial_days_remaining: trialDaysRemaining,
        }
      : null,

    plan: currentPlan,

    subscriptionHistory: subscriptionHistory ?? [],

    subscriptionEvents: subscriptionEvents ?? [],

    invoices: invoices ?? [],

    transactions: transactions ?? [],

    billingEnabled:
      process.env.SAAS_BILLING_ENABLED === "true",
  },
  {
    headers: {
      "Cache-Control": "private, no-store, no-cache, max-age=0, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  }
);
  } catch (error) {
    console.error("SAAS SUBSCRIPTION API ERROR:", error);

    return noStoreJson(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}