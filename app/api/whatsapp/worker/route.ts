import { NextRequest, NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

type ClaimedEvent = {
  event_id: string;
  claim_token: string;
  payload: Record<string, unknown>;
  phone_number_id: string | null;
  processing_attempts: number;
};

type MetaMessage = {
  id?: unknown;
  from?: unknown;
  timestamp?: unknown;
  type?: unknown;
};

type MetaChangeValue = {
  metadata?: {
    phone_number_id?: unknown;
  };
  messages?: unknown;
  statuses?: unknown;
};

class PermanentProcessingError extends Error {}

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, max-age=0",
    },
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return null;
}

function unixTimestampToISO(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{1,12}$/.test(value)) {
    return null;
  }

  const milliseconds = Number(value) * 1000;
  const date = new Date(milliseconds);

  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function normalizePhone(value: string): string {
  return value.replace(/[^\d+]/g, "");
}

export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return response({ error: "Unauthorized." }, 401);
  }

  try {
    const supabase = getSupabaseAdmin();

    const { error: recoveryError } = await supabase.rpc(
      "fail_exhausted_whatsapp_webhook_events"
    );

    if (recoveryError) {
      throw new Error("Unable to recover exhausted WhatsApp events.");
    }

    const now = new Date().toISOString();

    const { data: queued, error: queuedError } = await supabase
      .from("whatsapp_webhook_events")
      .select("id")
      .in("processing_status", ["pending", "failed"])
      .or(`next_retry_at.is.null,next_retry_at.lte.${now}`)
      .eq("signature_verified", true)
      .order("received_at", { ascending: true })
      .limit(10);

    if (queuedError) {
      throw new Error("Unable to retrieve queued WhatsApp events.");
    }

    const { data: expired, error: expiredError } = await supabase
      .from("whatsapp_webhook_events")
      .select("id")
      .eq("processing_status", "processing")
      .lte("lease_expires_at", now)
      .eq("signature_verified", true)
      .order("received_at", { ascending: true })
      .limit(10);

    if (expiredError) {
      throw new Error("Unable to retrieve expired WhatsApp leases.");
    }

    const queuedIds = (queued ?? []).map((event) => event.id);
    const expiredIds = (expired ?? []).map((event) => event.id);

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
    let messagesStored = 0;
    let duplicateMessages = 0;
    let statusesIgnored = 0;

    for (const eventId of eventIds) {
      const { data: claimData, error: claimError } =
        await supabase.rpc("claim_whatsapp_webhook_event", {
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
        const payload = asRecord(claim.payload);

        if (
          !payload ||
          payload.object !== "whatsapp_business_account" ||
          !Array.isArray(payload.entry)
        ) {
          throw new PermanentProcessingError(
            "Invalid WhatsApp webhook payload."
          );
        }

        let eventMessagesStored = 0;
        let eventDuplicates = 0;
        let eventStatusesIgnored = 0;

        for (const entryValue of payload.entry) {
          const entry = asRecord(entryValue);

          if (!entry || !Array.isArray(entry.changes)) {
            continue;
          }

          for (const changeValue of entry.changes) {
            const change = asRecord(changeValue);
            const value = asRecord(change?.value);

            if (!value) {
              continue;
            }

            const metadata = asRecord(value.metadata);
            const rawPhoneNumberId = metadata?.phone_number_id;

            const phoneNumberId =
              typeof rawPhoneNumberId === "string"
                ? rawPhoneNumberId
                : claim.phone_number_id;

            if (!phoneNumberId) {
              throw new PermanentProcessingError(
                "WhatsApp phone number ID is missing."
              );
            }

            if (
              Array.isArray(value.statuses) &&
              value.statuses.length > 0
            ) {
              eventStatusesIgnored += value.statuses.length;
            }

            if (
              !Array.isArray(value.messages) ||
              value.messages.length === 0
            ) {
              continue;
            }

            const { data: account, error: accountError } =
              await supabase
                .from("gym_whatsapp_accounts")
                .select("gym_id")
                .eq("phone_number_id", phoneNumberId)
                .eq("is_active", true)
                .maybeSingle();

            if (accountError) {
              throw new Error(
                "Unable to resolve the GymOS WhatsApp account."
              );
            }

            if (!account) {
              throw new PermanentProcessingError(
                "No active GymOS WhatsApp account is configured for this phone number."
              );
            }

            for (const messageValue of value.messages) {
              const message = asRecord(messageValue) as MetaMessage | null;

              if (!message) {
                throw new PermanentProcessingError(
                  "Invalid inbound WhatsApp message."
                );
              }

              const messageId =
                typeof message.id === "string" ? message.id : null;

              const sender =
                typeof message.from === "string"
                  ? normalizePhone(message.from)
                  : "";

              const messageType =
                typeof message.type === "string" ? message.type : null;

              const timestamp = unixTimestampToISO(message.timestamp);

              if (
                !messageId ||
                !sender ||
                !messageType ||
                !timestamp
              ) {
                throw new PermanentProcessingError(
                  "Inbound WhatsApp message metadata is incomplete."
                );
              }

              const { data: inserted, error: insertError } =
                await supabase
                  .from("whatsapp_inbound_messages")
                  .upsert(
                    {
                      meta_message_id: messageId,
                      gym_id: account.gym_id,
                      phone_number_id: phoneNumberId,
                      sender_phone: sender,
                      message_type: messageType,
                      message_timestamp: timestamp,
                      processing_status: "processed",
                      processed_at: new Date().toISOString(),
                    },
                    {
                      onConflict: "meta_message_id",
                      ignoreDuplicates: true,
                    }
                  )
                  .select("id");

              if (insertError) {
                throw new Error(
                  "Unable to store inbound WhatsApp message."
                );
              }

              if (inserted && inserted.length > 0) {
                eventMessagesStored++;
              } else {
                eventDuplicates++;
              }
            }
          }
        }

        const { data: completed, error: completionError } =
          await supabase.rpc("complete_whatsapp_webhook_event", {
            p_event_id: claim.event_id,
            p_claim_token: claim.claim_token,
          });

        if (completionError || completed !== true) {
          throw new Error(
            "WhatsApp webhook claim completion failed."
          );
        }

        messagesStored += eventMessagesStored;
        duplicateMessages += eventDuplicates;
        statusesIgnored += eventStatusesIgnored;
        processed++;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "WhatsApp event processing failed.";

        const { data: failureRecorded, error: failureError } =
          await supabase.rpc("fail_whatsapp_webhook_event", {
            p_event_id: claim.event_id,
            p_claim_token: claim.claim_token,
            p_error: message.slice(0, 1000),
            p_retryable: !(error instanceof PermanentProcessingError),
          });

        if (failureError || failureRecorded !== true) {
          console.error(
            "WHATSAPP FAILURE RECORD ERROR:",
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
      messagesStored,
      duplicateMessages,
      statusesIgnored,
    });
  } catch (error) {
    console.error("WHATSAPP WORKER ERROR:", error);

    return response(
      { error: "WhatsApp worker failed." },
      500
    );
  }
}