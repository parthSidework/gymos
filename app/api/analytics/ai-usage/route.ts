import { connection, NextRequest, NextResponse } from "next/server";
import { getAuthenticatedGymContext } from "@/lib/ai/auth";
import { createClient } from "@/lib/supabase/server";
import { checkFeatureLevel } from "@/lib/saas/entitlements";


const ALLOWED_RANGES = [7, 30, 90] as const;

export async function GET(request: NextRequest) {
  // Ensure this API executes at request time, not during prerendering.
  // Keep outside try/catch so Next.js can handle its prerender bailout.
  await connection();

  try {

    // 1. Authenticate owner/admin
    const auth = await getAuthenticatedGymContext(["owner", "admin"]);

    if (!auth.success) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const { gymId } = auth.context;
    // AI usage analytics requires advanced business analytics.
const featureAccess = await checkFeatureLevel(
  gymId,
  "business_analytics",
  "advanced"
);

if (!featureAccess.allowed) {
  return NextResponse.json(
    {
      error: "AI usage analytics requires the Professional or Enterprise plan.",
      code: "FEATURE_NOT_AVAILABLE",
    },
    { status: 403 }
  );
}

    // 2. Validate date range
    const requestedRange = Number(
      request.nextUrl.searchParams.get("days") || "30"
    );

    if (
      !ALLOWED_RANGES.includes(
        requestedRange as (typeof ALLOWED_RANGES)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Invalid date range. Use 7, 30, or 90 days." },
        { status: 400 }
      );
    }

    const days = requestedRange;

    const startDate = new Date();
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));
    startDate.setUTCHours(0, 0, 0, 0);

    // 3. Fetch only this gym's AI usage
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("ai_usage_logs")
      .select(
        "provider, feature, model, input_tokens, output_tokens, status, latency_ms, estimated_cost_usd, created_at"
      )
      .eq("gym_id", gymId)
      .gte("created_at", startDate.toISOString())
      .order("created_at", { ascending: false })
      .limit(5000);

    if (error) {
      console.error("AI usage analytics query failed:", error.message);

      return NextResponse.json(
        { error: "Unable to retrieve AI usage analytics." },
        { status: 500 }
      );
    }

    const logs = data || [];

    // 4. Overall metrics
    const totalRequests = logs.length;

    const successfulRequests = logs.filter(
      (log) => log.status === "success"
    ).length;

    const failedRequests = logs.filter(
      (log) => log.status === "failed"
    ).length;

    const rateLimitedRequests = logs.filter(
      (log) => log.status === "rate_limited"
    ).length;

    const totalInputTokens = logs.reduce(
      (sum, log) => sum + Number(log.input_tokens || 0),
      0
    );

    const totalOutputTokens = logs.reduce(
      (sum, log) => sum + Number(log.output_tokens || 0),
      0
    );

    const validLatencies = logs
      .map((log) => log.latency_ms)
      .filter(
        (value): value is number =>
          typeof value === "number" && Number.isFinite(value)
      );

    const averageLatencyMs =
      validLatencies.length > 0
        ? Math.round(
            validLatencies.reduce((sum, value) => sum + value, 0) /
              validLatencies.length
          )
        : 0;

    // 5. Provider breakdown
    const providerMap = new Map<
      string,
      {
        requests: number;
        inputTokens: number;
        outputTokens: number;
      }
    >();

    // 6. Feature breakdown
    const featureMap = new Map<
      string,
      {
        requests: number;
        inputTokens: number;
        outputTokens: number;
      }
    >();

    // 7. Daily usage
    const dailyMap = new Map<
      string,
      {
        requests: number;
        inputTokens: number;
        outputTokens: number;
      }
    >();

    for (const log of logs) {
      const inputTokens = Number(log.input_tokens || 0);
      const outputTokens = Number(log.output_tokens || 0);

      const provider = providerMap.get(log.provider) || {
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
      };

      provider.requests += 1;
      provider.inputTokens += inputTokens;
      provider.outputTokens += outputTokens;

      providerMap.set(log.provider, provider);

      const feature = featureMap.get(log.feature) || {
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
      };

      feature.requests += 1;
      feature.inputTokens += inputTokens;
      feature.outputTokens += outputTokens;

      featureMap.set(log.feature, feature);

      const date = new Date(log.created_at)
        .toISOString()
        .slice(0, 10);

      const daily = dailyMap.get(date) || {
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
      };

      daily.requests += 1;
      daily.inputTokens += inputTokens;
      daily.outputTokens += outputTokens;

      dailyMap.set(date, daily);
    }

    // 8. Recorded costs are not necessarily actual provider costs.
    const recordedCostUsd = logs.reduce(
      (sum, log) => sum + Number(log.estimated_cost_usd || 0),
      0
    );

    // 9. Return analytics
    return NextResponse.json({
      success: true,
      range: days,

      summary: {
        totalRequests,
        successfulRequests,
        failedRequests,
        rateLimitedRequests,
        totalInputTokens,
        totalOutputTokens,
        totalTokens: totalInputTokens + totalOutputTokens,
        averageLatencyMs,
        recordedCostUsd,
        costTrackingAvailable: false,
      },

      providers: Array.from(providerMap.entries()).map(
        ([provider, metrics]) => ({
          provider,
          ...metrics,
        })
      ),

      features: Array.from(featureMap.entries()).map(
        ([feature, metrics]) => ({
          feature,
          ...metrics,
        })
      ),

      dailyUsage: Array.from(dailyMap.entries())
        .map(([date, metrics]) => ({
          date,
          ...metrics,
        }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    });
  } catch (error) {
    console.error(
      "AI usage analytics API error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}