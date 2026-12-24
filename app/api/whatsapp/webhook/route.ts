import { createHash, createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

const MAX_WEBHOOK_SIZE = 1024 * 1024;

function webhookJson(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, max-age=0",
      Pragma: "no-cache",
    },
  });
}

function safeEqual(a: string, b: string): boolean {
  const first = Buffer.from(a, "utf8");
  const second = Buffer.from(b, "utf8");

  return (
    first.length === second.length &&
    timingSafeEqual(first, second)
  );
}

async function readBoundedBody(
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

  return {
    rawBody: Buffer.concat(
      chunks.map((chunk) => Buffer.from(chunk)),
      totalBytes
    ).toString("utf8"),
    tooLarge: false,
  };
}

function verifyMetaSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET;

  if (!appSecret || !signature) return false;

  if (!/^sha256=[a-fA-F0-9]{64}$/.test(signature)) {
    return false;
  }

  try {
    const expected = createHmac("sha256", appSecret)
      .update(rawBody, "utf8")
      .digest();

    const received = Buffer.from(signature.slice(7), "hex");

    return (
      expected.length === received.length &&
      timingSafeEqual(expected, received)
    );
  } catch {
    return false;
  }
}

function getWebhookMetadata(payload: Record<string, unknown>) {
  let metaAccountId: string | null = null;
  let phoneNumberId: string | null = null;

  const entries = Array.isArray(payload.entry)
    ? payload.entry
    : [];

  for (const entry of entries) {
    if (
      typeof entry !== "object" ||
      entry === null ||
      Array.isArray(entry)
    ) {
      continue;
    }

    const item = entry as Record<string, unknown>;

    if (!metaAccountId && typeof item.id === "string") {
      metaAccountId = item.id;
    }

    const changes = Array.isArray(item.changes)
      ? item.changes
      : [];

    for (const change of changes) {
      if (
        typeof change !== "object" ||
        change === null ||
        Array.isArray(change)
      ) {
        continue;
      }

      const changeItem = change as Record<string, unknown>;

      if (
        typeof changeItem.value !== "object" ||
        changeItem.value === null ||
        Array.isArray(changeItem.value)
      ) {
        continue;
      }

      const value = changeItem.value as Record<string, unknown>;

      if (
        typeof value.metadata === "object" &&
        value.metadata !== null &&
        !Array.isArray(value.metadata)
      ) {
        const metadata = value.metadata as Record<string, unknown>;

        if (typeof metadata.phone_number_id === "string") {
          phoneNumberId = metadata.phone_number_id;
          break;
        }
      }
    }

    if (phoneNumberId) break;
  }

  return { metaAccountId, phoneNumberId };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;

  if (
    mode !== "subscribe" ||
    !verifyToken ||
    !token ||
    !challenge ||
    !safeEqual(token, verifyToken)
  ) {
    return new NextResponse("Verification failed", {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  }

  return new NextResponse(challenge, {
    status: 200,
    headers: {
      "Content-Type": "text/plain",
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    if (!process.env.WHATSAPP_APP_SECRET) {
      return webhookJson(
        { error: "WhatsApp webhook is not configured." },
        503
      );
    }

    const contentLength = request.headers.get("content-length");

    if (contentLength !== null) {
      if (!/^\d+$/.test(contentLength)) {
        return webhookJson(
          { error: "Invalid Content-Length." },
          400
        );
      }

      const size = Number(contentLength);

      if (!Number.isSafeInteger(size)) {
        return webhookJson(
          { error: "Invalid Content-Length." },
          400
        );
      }

      if (size > MAX_WEBHOOK_SIZE) {
        return webhookJson(
          { error: "Webhook payload is too large." },
          413
        );
      }
    }

    const { rawBody, tooLarge } = await readBoundedBody(request);

    if (tooLarge) {
      return webhookJson(
        { error: "Webhook payload is too large." },
        413
      );
    }

    if (!rawBody) {
      return webhookJson(
        { error: "Empty webhook payload." },
        400
      );
    }

    const signature = request.headers.get("x-hub-signature-256");

    if (!verifyMetaSignature(rawBody, signature)) {
      return webhookJson(
        { error: "Invalid webhook signature." },
        401
      );
    }

    let payload: Record<string, unknown>;

    try {
      const parsed: unknown = JSON.parse(rawBody);

      if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
      ) {
        throw new Error("Invalid payload");
      }

      payload = parsed as Record<string, unknown>;
    } catch {
      return webhookJson(
        { error: "Invalid webhook JSON payload." },
        400
      );
    }

    if (payload.object !== "whatsapp_business_account") {
      return webhookJson(
        { error: "Unsupported webhook object." },
        400
      );
    }

    const { metaAccountId, phoneNumberId } =
      getWebhookMetadata(payload);

    const deliveryHash = createHash("sha256")
      .update(rawBody, "utf8")
      .digest("hex");

    const supabase = getSupabaseAdmin();

    type WebhookInsert = {
      delivery_hash: string;
      meta_account_id: string | null;
      phone_number_id: string | null;
      payload: Record<string, unknown>;
      signature_verified: boolean;
      processing_status: string;
      processing_attempts: number;
    };

    const webhookTable = supabase as unknown as {
      from: (table: string) => {
        insert: (
          values: WebhookInsert
        ) => Promise<{
          error: { code?: string; message: string } | null;
        }>;
      };
    };

    const { error } = await webhookTable
      .from("whatsapp_webhook_events")
      .insert({
        delivery_hash: deliveryHash,
        meta_account_id: metaAccountId,
        phone_number_id: phoneNumberId,
        payload,
        signature_verified: true,
        processing_status: "pending",
        processing_attempts: 0,
      });

    if (error) {
      if (error.code === "23505") {
        return webhookJson({
          success: true,
          duplicate: true,
        });
      }

      console.error(
        "WHATSAPP WEBHOOK STORAGE ERROR:",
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
    });
  } catch (error) {
    console.error("WHATSAPP WEBHOOK ERROR:", error);

    return webhookJson(
      { error: "Unexpected webhook processing error." },
      500
    );
  }
}
