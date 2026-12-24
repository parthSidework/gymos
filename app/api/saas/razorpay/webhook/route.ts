
import { NextRequest, NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay/security";

const MAX_WEBHOOK_SIZE = 1024 * 1024;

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

// Reusable no-cache JSON response helper.
function webhookJson(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, max-age=0",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}
async function readBoundedWebhookBody(
  request: NextRequest
): Promise<{ rawBody: string; tooLarge: boolean }> {
  const reader = request.body?.getReader();

  if (!reader) {
    return { rawBody: "", tooLarge: false };
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > MAX_WEBHOOK_SIZE) {
        await reader.cancel();

        return { rawBody: "", tooLarge: true };
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const rawBody = Buffer.concat(
    chunks.map((chunk) => Buffer.from(chunk)),
    totalBytes
  ).toString("utf8");

  return { rawBody, tooLarge: false };
}

export async function POST(request: NextRequest) {
  try {
    // Billing must be explicitly enabled before processing webhooks.
    if (process.env.SAAS_BILLING_ENABLED !== "true") {
      return webhookJson(
        { error: "SaaS billing is currently disabled." },
        503
      );
    }

    // Validate Content-Length when provided.
const contentLengthHeader = request.headers.get("content-length");

if (contentLengthHeader !== null) {
  if (!/^\d+$/.test(contentLengthHeader)) {
    return webhookJson(
      { error: "Invalid Content-Length header." },
      400
    );
  }

  const contentLength = Number(contentLengthHeader);

  if (!Number.isSafeInteger(contentLength)) {
    return webhookJson(
      { error: "Invalid Content-Length header." },
      400
    );
  }

  if (contentLength > MAX_WEBHOOK_SIZE) {
    return webhookJson(
      { error: "Webhook payload is too large." },
      413
    );
  }
}

// Read the raw request body with a streaming size limit.
const { rawBody, tooLarge } = await readBoundedWebhookBody(request);

if (tooLarge) {
  return webhookJson(
    { error: "Webhook payload is too large." },
    413
  );
}

    // Read Razorpay headers.
    const signature = request.headers.get("x-razorpay-signature");
    const eventId = request.headers.get("x-razorpay-event-id");

    if (!signature || !eventId) {
      return webhookJson(
        { error: "Required webhook headers are missing." },
        400
      );
    }

    const normalizedEventId = eventId.trim();

    if (
      normalizedEventId.length === 0 ||
      normalizedEventId.length > 255
    ) {
      return webhookJson(
        { error: "Invalid webhook event ID." },
        400
      );
    }

    // Verify signature before trusting or parsing the payload.
    const signatureValid = verifyRazorpayWebhookSignature(
      rawBody,
      signature
    );

    if (!signatureValid) {
      return webhookJson(
        { error: "Invalid webhook signature." },
        401
      );
    }

    // Parse verified JSON.
    let payload: Record<string, unknown>;

    try {
      const parsed: unknown = JSON.parse(rawBody);

      if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
      ) {
        throw new Error("Invalid webhook payload.");
      }

      payload = parsed as Record<string, unknown>;
    } catch {
      return webhookJson(
        { error: "Invalid webhook JSON payload." },
        400
      );
    }

    const eventType =
      typeof payload.event === "string" ? payload.event : null;

    if (!eventType) {
      return webhookJson(
        { error: "Webhook event type is missing." },
        400
      );
    }

    // Extract Razorpay entity identifiers.
    const payloadObject =
      typeof payload.payload === "object" &&
      payload.payload !== null
        ? payload.payload as Record<string, unknown>
        : {};

    const paymentEntity = getEntityId(
      (payloadObject.payment as Record<string, unknown> | undefined)?.entity
    );

    const subscriptionEntity = getEntityId(
      (payloadObject.subscription as Record<string, unknown> | undefined)?.entity
    );

    const orderEntity = getEntityId(
      (payloadObject.order as Record<string, unknown> | undefined)?.entity
    );

    // Store the verified event using the trusted admin client.
    const supabase = getSupabaseAdmin();

    const insertWebhookEvent = supabase
      .from("saas_webhook_events").insert as unknown as (
        values: {
          event_id: string;
          event_type: string;
          razorpay_payment_id: string | null;
          razorpay_subscription_id: string | null;
          razorpay_order_id: string | null;
          payload: Record<string, unknown>;
          signature_verified: boolean;
          processing_status: string;
          processing_attempts: number;
        }
      ) => Promise<{
        error: { code?: string; message: string } | null;
      }>;

    const { error } = await insertWebhookEvent({
      event_id: normalizedEventId,
      event_type: eventType,
      razorpay_payment_id: paymentEntity,
      razorpay_subscription_id: subscriptionEntity,
      razorpay_order_id: orderEntity,
      payload,
      signature_verified: true,
      processing_status: "pending",
      processing_attempts: 0,
    });

    if (error) {
      // Razorpay may retry an event already received.
      if (error.code === "23505") {
        return webhookJson({
          success: true,
          duplicate: true,
          message: "Webhook event was already received.",
        });
      }

      console.error(
        "RAZORPAY WEBHOOK STORAGE ERROR:",
        error.message
      );

      return webhookJson(
        { error: "Unable to store webhook event." },
        500
      );
    }

    return webhookJson({
      success: true,
      received: true,
      message: "Webhook event stored successfully.",
    });
  } catch (error) {
    console.error("RAZORPAY WEBHOOK ERROR:", error);

    return webhookJson(
      { error: "Unexpected webhook processing error." },
      500
    );
  }
}