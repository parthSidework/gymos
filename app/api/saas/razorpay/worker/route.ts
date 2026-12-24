import { NextRequest, NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getRazorpayClient } from "@/lib/razorpay/server";

import {
  verifyAndSettleRazorpayPayment,
  verifyAndSettleRazorpayRenewalPayment,
  RazorpayVerificationError,
} from "@/lib/razorpay/verification";

type ClaimedEvent = {
  event_id: string;
  claim_token: string;
  event_type: string;
  payload: Record<string, unknown>;
  razorpay_payment_id: string | null;
  razorpay_subscription_id: string | null;
  razorpay_order_id: string | null;
  processing_attempts: number;
};

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, max-age=0",
    },
  });
}

function getEntityId(value: unknown): string | null {
  if (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string"
  ) {
    return value.id;
  }

  return null;
}

function unixTimestampToISO(value: unknown): string {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    throw new RazorpayVerificationError(
      "Invalid Razorpay billing period."
    );
  }

  const date = new Date(value * 1000);

  if (!Number.isFinite(date.getTime())) {
    throw new RazorpayVerificationError(
      "Invalid Razorpay billing period."
    );
  }

  return date.toISOString();
}

export async function POST(request: NextRequest) {
  if (process.env.SAAS_BILLING_ENABLED !== "true") {
    return response({ error: "SaaS billing is disabled." }, 503);
  }

  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return response({ error: "Unauthorized." }, 401);
  }

  try {
    const supabase = getSupabaseAdmin() as any;
    const razorpay = getRazorpayClient();

    const now = new Date().toISOString();

    // Find pending and retry-ready events.
    const { data: queued, error: queuedError } = await supabase
      .from("saas_webhook_events")
      .select("id")
      .in("processing_status", ["pending", "failed"])
      .or(`next_retry_at.is.null,next_retry_at.lte.${now}`)
      .order("received_at", { ascending: true })
      .limit(10);

    if (queuedError) {
      throw new Error("Unable to retrieve queued webhook events.");
    }

    // Also find events whose previous worker lease expired.
    const { data: expired, error: expiredError } = await supabase
      .from("saas_webhook_events")
      .select("id")
      .eq("processing_status", "processing")
      .lte("lease_expires_at", now)
      .order("received_at", { ascending: true })
      .limit(10);

    if (expiredError) {
      throw new Error("Unable to retrieve expired webhook leases.");
    }

    const queuedIds = (queued ?? []).map(
  (event: { id: string }) => event.id
);

const expiredIds = (expired ?? []).map(
  (event: { id: string }) => event.id
);

// Reserve capacity for both new events and expired leases.
const eventIds = Array.from(
  new Set([
    ...expiredIds.slice(0, 5),
    ...queuedIds.slice(0, 5),
    ...expiredIds.slice(5),
    ...queuedIds.slice(5),
  ])
).slice(0, 10);

    let processed = 0;
    let failed = 0;
    let skipped = 0;

    for (const eventId of eventIds) {
      const { data: claimData, error: claimError } =
        await supabase.rpc("claim_saas_webhook_event", {
          p_event_id: eventId,
        });

      if (claimError) {
        failed++;
        continue;
      }

      const claim = (
        Array.isArray(claimData) ? claimData[0] : claimData
      ) as ClaimedEvent | null;

      if (!claim?.claim_token || !claim.event_id) {
        skipped++;
        continue;
      }

      try {
        const payload = claim.payload;

        if (
          typeof payload.event !== "string" ||
          payload.event !== claim.event_type
        ) {
          throw new RazorpayVerificationError(
            "Stored webhook event type does not match its signed payload."
          );
        }

        // Only subscription.charged enters payment settlement.
        if (claim.event_type !== "subscription.charged") {
          const { data: completed, error } = await supabase.rpc(
            "complete_saas_webhook_event",
            {
              p_event_id: claim.event_id,
              p_claim_token: claim.claim_token,
            }
          );

          if (error || completed !== true) {
            throw new Error("Unable to complete unsupported event.");
          }

          processed++;
          continue;
        }

        const payloadData =
          typeof payload.payload === "object" &&
          payload.payload !== null
            ? (payload.payload as Record<string, unknown>)
            : {};

        const paymentEntity =
          typeof payloadData.payment === "object" &&
          payloadData.payment !== null
            ? (payloadData.payment as Record<string, unknown>).entity
            : null;

        const subscriptionEntity =
          typeof payloadData.subscription === "object" &&
          payloadData.subscription !== null
            ? (payloadData.subscription as Record<string, unknown>).entity
            : null;

        const paymentId = getEntityId(paymentEntity);
        const subscriptionId = getEntityId(subscriptionEntity);

        if (
          !paymentId ||
          !subscriptionId ||
          !claim.razorpay_payment_id ||
          !claim.razorpay_subscription_id ||
          paymentId !== claim.razorpay_payment_id ||
          subscriptionId !== claim.razorpay_subscription_id
        ) {
          throw new RazorpayVerificationError(
            "Webhook payment and subscription identifiers are missing or inconsistent."
          );
        }

        // Find the original GymOS subscription-creation transaction.
        const { data: initialTransactions, error: initialError } =
          await supabase
            .from("saas_payment_transactions")
            .select("id,status,razorpay_payment_id")
            .eq("razorpay_subscription_id", subscriptionId)
            .limit(2);

        if (initialError) {
          throw new Error(
            "Unable to retrieve initial GymOS payment transaction."
          );
        }

        if (
          initialTransactions &&
          initialTransactions.length > 1
        ) {
          throw new RazorpayVerificationError(
            "Multiple initial transactions match this provider subscription."
          );
        }

        const initialTransaction = initialTransactions?.[0];
        if (
  initialTransaction &&
  !["created", "authorized", "captured"].includes(
    initialTransaction.status
  )
) {
  throw new RazorpayVerificationError(
    "Initial GymOS payment transaction is not in a settleable state."
  );
}

        // INITIAL PAYMENT:
        // The initial transaction has not been captured yet.
        if (
          initialTransaction &&
          ["created", "authorized"].includes(
            initialTransaction.status
          )
        ) {
          await verifyAndSettleRazorpayPayment({
            transactionId: initialTransaction.id,
            paymentId,
          });
        }

        // DUPLICATE INITIAL PAYMENT:
        // Same provider payment ID; existing settlement is idempotent.
        else if (
          initialTransaction &&
          initialTransaction.status === "captured" &&
          initialTransaction.razorpay_payment_id === paymentId
        ) {
          await verifyAndSettleRazorpayPayment({
            transactionId: initialTransaction.id,
            paymentId,
          });
        }

        // RENEWAL PAYMENT:
        // A different payment ID means a new billing cycle.
        else {
          // Independently fetch the provider subscription.
          const providerSubscription =
            await razorpay.subscriptions.fetch(subscriptionId);

          if (
            providerSubscription.id !== subscriptionId ||
            providerSubscription.status !== "active"
          ) {
            throw new RazorpayVerificationError(
              "Razorpay subscription is not active."
            );
          }

          const periodStart = unixTimestampToISO(
            providerSubscription.current_start
          );

          const periodEnd = unixTimestampToISO(
            providerSubscription.current_end
          );

          if (
            new Date(periodEnd).getTime() <=
            new Date(periodStart).getTime()
          ) {
            throw new RazorpayVerificationError(
              "Invalid Razorpay renewal billing period."
            );
          }

          // Initialize or reuse the GymOS renewal invoice and transaction.
          const { data: renewalData, error: renewalError } =
            await supabase.rpc("initialize_gymos_renewal", {
              p_razorpay_subscription_id: subscriptionId,
              p_period_start: periodStart,
              p_period_end: periodEnd,
            });

          if (renewalError) {
            throw new Error(
              "Unable to initialize GymOS renewal invoice."
            );
          }

          const renewal =
            Array.isArray(renewalData)
              ? renewalData[0]
              : renewalData;

          if (
            !renewal ||
            typeof renewal !== "object" ||
            renewal.success !== true ||
            typeof renewal.transaction_id !== "string"
          ) {
            throw new Error(
              "GymOS returned an invalid renewal initialization response."
            );
          }

          // Independently verify the payment and settle the renewal.
          await verifyAndSettleRazorpayRenewalPayment({
            transactionId: renewal.transaction_id,
            paymentId,
            razorpaySubscriptionId: subscriptionId,
          });
        }

        // Complete the webhook claim only after successful settlement.
        const { data: completed, error: completionError } =
          await supabase.rpc("complete_saas_webhook_event", {
            p_event_id: claim.event_id,
            p_claim_token: claim.claim_token,
          });

        if (completionError || completed !== true) {
          throw new Error("Webhook claim completion failed.");
        }

        processed++;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Webhook processing failed.";

        const {
  data: failureRecorded,
  error: failureError,
} = await supabase.rpc("fail_saas_webhook_event", {
  p_event_id: claim.event_id,
  p_claim_token: claim.claim_token,
  p_error: message.slice(0, 1000),
  p_retryable:
    !(error instanceof RazorpayVerificationError),
});

if (failureError || failureRecorded !== true) {
  console.error(
    "WEBHOOK FAILURE RECORD ERROR:",
    failureError ?? "Claim was stale or its lease expired."
  );
}

        failed++;
      }
    }

    return response({
      success: true,
      discovered: eventIds.length,
      processed,
      failed,
      skipped,
    });
  } catch (error) {
    console.error("SAAS WEBHOOK WORKER ERROR:", error);

    return response(
      { error: "Webhook worker failed." },
      500
    );
  }
}