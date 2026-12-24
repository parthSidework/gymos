import "server-only";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

type RateLimitResult = {
  allowed: boolean;
  error?: string;
  code?: "RATE_LIMIT_EXCEEDED" | "RATE_LIMIT_UNAVAILABLE";
};

export async function checkAIRateLimit(
  gymId: string,
  userId: string
): Promise<RateLimitResult> {
  try {
    if (!gymId || !userId) {
      return {
        allowed: false,
        error: "Missing gym or user context.",
        code: "RATE_LIMIT_UNAVAILABLE",
      };
    }

    const admin = getSupabaseAdmin() as unknown as {
      rpc: (
        functionName: "check_ai_request_limit",
        args: {
          p_gym_id: string;
          p_user_id: string;
        }
      ) => Promise<{
        data: boolean | null;
        error: { message: string } | null;
      }>;
    };

    const { data, error } = await admin.rpc(
      "check_ai_request_limit",
      {
        p_gym_id: gymId,
        p_user_id: userId,
      }
    );

    if (error || typeof data !== "boolean") {
      console.error(
        "AI rate-limit verification failed:",
        error?.message ?? "Invalid RPC response"
      );

      return {
        allowed: false,
        error: "Unable to verify AI request limits.",
        code: "RATE_LIMIT_UNAVAILABLE",
      };
    }

    if (!data) {
      return {
        allowed: false,
        error: "AI request limit reached.",
        code: "RATE_LIMIT_EXCEEDED",
      };
    }

    return { allowed: true };
  } catch (error) {
    console.error(
      "AI rate-limit exception:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return {
      allowed: false,
      error: "AI rate-limit verification failed.",
      code: "RATE_LIMIT_UNAVAILABLE",
    };
  }
}