import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { AIProvider } from "@/lib/ai/provider";

export type AIUsageLog = {
  gymId: string;
  userId: string | null;
  provider: AIProvider;
  feature: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  estimatedCostUsd?: number;
  status: "success" | "failed" | "rate_limited";
  latencyMs?: number | null;
  errorCode?: string | null;
};

export async function logAIUsage(
  usage: AIUsageLog
): Promise<boolean> {
  try {
    if (
      !usage.gymId ||
      !usage.feature ||
      !usage.model ||
      !["gemini", "openai"].includes(usage.provider)
    ) {
      console.error("AI usage log rejected: required fields missing.");
      return false;
    }

    const inputTokens = usage.inputTokens ?? 0;
    const outputTokens = usage.outputTokens ?? 0;
    const estimatedCostUsd = usage.estimatedCostUsd ?? 0;
    const latencyMs = usage.latencyMs ?? null;

    if (
      !Number.isInteger(inputTokens) ||
      inputTokens < 0 ||
      !Number.isInteger(outputTokens) ||
      outputTokens < 0 ||
      !Number.isFinite(estimatedCostUsd) ||
      estimatedCostUsd < 0 ||
      (latencyMs !== null &&
        (!Number.isInteger(latencyMs) || latencyMs < 0))
    ) {
      console.error("AI usage log rejected: invalid usage values.");
      return false;
    }

    const admin = getSupabaseAdmin() as unknown as {
      from: (table: "ai_usage_logs") => {
        insert: (values: {
          gym_id: string;
          user_id: string | null;
          provider: AIProvider;
          feature: string;
          model: string;
          input_tokens: number;
          output_tokens: number;
          estimated_cost_usd: number;
          status: "success" | "failed" | "rate_limited";
          latency_ms: number | null;
          error_code: string | null;
        }) => Promise<{ error: { message: string } | null }>;
      };
    };

    const { error } = await admin
      .from("ai_usage_logs")
      .insert({
        gym_id: usage.gymId,
        user_id: usage.userId,
        provider: usage.provider,
        feature: usage.feature,
        model: usage.model,
        input_tokens: inputTokens,
        output_tokens: outputTokens,
        estimated_cost_usd: estimatedCostUsd,
        status: usage.status,
        latency_ms: latencyMs,
        error_code: usage.errorCode ?? null,
      });

    if (error) {
      console.error("AI usage logging failed:", error.message);
      return false;
    }

    return true;
  } catch (error) {
    console.error(
      "AI usage logging exception:",
      error instanceof Error ? error.message : "Unknown error"
    );
    return false;
  }
}