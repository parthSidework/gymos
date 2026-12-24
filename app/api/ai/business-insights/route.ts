import { NextRequest, NextResponse } from "next/server";
import { validateSameOrigin } from "@/lib/ai/security";
import { classifyAIError } from "@/lib/ai/security";
import { getAuthenticatedGymContext } from "@/lib/ai/auth";
import { generateAIText } from "@/lib/ai/provider";
import { getAIConfig } from "@/lib/ai/config";
import { checkAIRateLimit } from "@/lib/ai/rate-limit";
import { logAIUsage } from "@/lib/ai/usage";
import { createClient } from "@/lib/supabase/server";
import { checkFeatureAccess } from "@/lib/saas/entitlements";
import {
  getISTDateParts,
  getISTDateString,
  getISTMonthDateString,
} from "@/lib/date-utils";

export async function POST(request: NextRequest) {
  const originError = validateSameOrigin(request);

  if (originError) {
    return originError;
  }

  const startedAt = Date.now();

  // 1. Authenticate owner/admin
  const auth = await getAuthenticatedGymContext(["owner", "admin"]);

  if (!auth.success) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status }
    );
  }

  const { gymId, userId } = auth.context;
    // Enforce the gym's analytics entitlement.
  try {
    const entitlement = await checkFeatureAccess(
      gymId,
      "business_analytics"
    );

    if (!entitlement.allowed) {
      return NextResponse.json(
        {
          error: "Business Analytics is unavailable under your current subscription.",
          code: "FEATURE_NOT_AVAILABLE",
        },
        { status: 403 }
      );
    }
  } catch (error) {
    console.error("Business analytics entitlement verification failed:", error);

    return NextResponse.json(
      { error: "Unable to verify subscription access." },
      { status: 503 }
    );
  }

  // 2. Validate AI provider configuration.
const aiConfig = getAIConfig();

if (!aiConfig.success) {
  return NextResponse.json(
    {
      error: aiConfig.error,
      code: aiConfig.code,
    },
    { status: 503 }
  );
}

const { provider, model } = aiConfig;

  // 3. Check rate limit
  const rateLimit = await checkAIRateLimit(gymId, userId);

  if (!rateLimit.allowed) {
  const limitExceeded =
    rateLimit.code === "RATE_LIMIT_EXCEEDED";

  if (limitExceeded) {
    await logAIUsage({
      gymId,
      userId,
      provider,
      feature: "business_insights",
      model,
      status: "rate_limited",
      latencyMs: Date.now() - startedAt,
      errorCode: "RATE_LIMIT_EXCEEDED",
    });
  }

  return NextResponse.json(
    {
      error:
        rateLimit.error ??
        "Unable to verify AI request limits.",
      code: rateLimit.code,
    },
    { status: limitExceeded ? 429 : 503 }
  );
}

  try {
    const supabase = await createClient();

    // 4. Calculate IST date boundaries
    const { year, month, day } = getISTDateParts();

    const today = getISTDateString();

    const currentMonthStart = getISTMonthDateString(0);
    const nextMonthStart = getISTMonthDateString(1);
    const previousMonthStart = getISTMonthDateString(-1);
    const last12MonthsStart = getISTMonthDateString(-11);

    const next30Days = getISTDateString(
      new Date(Date.UTC(year, month, day + 30))
    );

    // 5. Fetch gym-specific business data
    const [
      membersResult,
      memberStatusesResult,
      membershipsResult,
      revenueResult,
      expensesResult,
      upcomingRenewalsResult,
      paymentAlertsResult,
    ] = await Promise.all([
      // Total active/non-archived members
      supabase
        .from("members")
        .select("id", { count: "exact", head: true })
        .eq("gym_id", gymId)
        .eq("is_archived", false),

      // Member status breakdown
      supabase.rpc("get_member_status_counts", {
        p_gym_id: gymId,
      }),

      // Active memberships
supabase
  .from("member_memberships")
  .select(
    "id, members!member_memberships_gym_member_fk!inner(is_archived)",
    {
      count: "exact",
      head: true,
    }
  )
  .eq("gym_id", gymId)
  .eq("status", "active")
  .eq("members.is_archived", false),

      // Last 12 months paid revenue
      supabase.rpc("get_monthly_gym_revenue", {
        p_gym_id: gymId,
        p_start_date: last12MonthsStart,
        p_end_date: nextMonthStart,
      }),

      // Last 12 months expenses
      supabase
        .from("expenses")
        .select("amount, expense_date")
        .eq("gym_id", gymId)
        .gte("expense_date", last12MonthsStart)
        .lt("expense_date", nextMonthStart),

      // Active memberships expiring within 30 days
      supabase
        .from("member_memberships")
        .select("id", { count: "exact", head: true })
        .eq("gym_id", gymId)
        .eq("status", "active")
        .gte("end_date", today)
        .lte("end_date", next30Days),

      // Pending and failed payments
      supabase
        .from("payments")
        .select("amount, payment_status")
        .eq("gym_id", gymId)
        .in("payment_status", ["pending", "failed"]),
    ]);

    // 6. Check database errors
    const queryChecks = [
  { name: "members", error: membersResult.error },
  { name: "memberStatuses", error: memberStatusesResult.error },
  { name: "memberships", error: membershipsResult.error },
  { name: "revenue", error: revenueResult.error },
  { name: "expenses", error: expensesResult.error },
  { name: "upcomingRenewals", error: upcomingRenewalsResult.error },
  { name: "paymentAlerts", error: paymentAlertsResult.error },
];

const failedQueries = queryChecks.filter(
  (query) => query.error
);

if (failedQueries.length > 0) {
  console.error(
    "BUSINESS INSIGHTS FAILED QUERIES:",
    JSON.stringify(
      failedQueries.map((query) => ({
        name: query.name,
        error: query.error,
      })),
      null,
      2
    )
  );

  throw new Error("BUSINESS_DATA_FETCH_FAILED");
}

    // 7. Calculate financial metrics
    type RevenueItem = {
      month_start: string;
      total_revenue: number | string;
    };

    type ExpenseItem = {
      amount: number | string;
      expense_date: string;
    };

    const revenueItems =
      (revenueResult.data || []) as RevenueItem[];

    const expenses =
      (expensesResult.data || []) as ExpenseItem[];

    const monthlyRevenue = revenueItems
      .filter((item) => {
        const [revenueYear, revenueMonth] =
          item.month_start.split("-").map(Number);

        return (
          revenueYear === year &&
          revenueMonth - 1 === month
        );
      })
      .reduce(
        (total, item) => total + Number(item.total_revenue),
        0
      );

    const previousMonthRevenue = revenueItems
      .filter((item) => {
        const [revenueYear, revenueMonth] =
          item.month_start.split("-").map(Number);

        const previousDate = new Date(
          Date.UTC(year, month - 1, 1)
        );

        return (
          revenueYear === previousDate.getUTCFullYear() &&
          revenueMonth - 1 === previousDate.getUTCMonth()
        );
      })
      .reduce(
        (total, item) => total + Number(item.total_revenue),
        0
      );

    const monthlyExpenses = expenses
      .filter(
        (expense) =>
          expense.expense_date >= currentMonthStart &&
          expense.expense_date < nextMonthStart
      )
      .reduce(
        (total, expense) => total + Number(expense.amount),
        0
      );

    const previousMonthExpenses = expenses
      .filter(
        (expense) =>
          expense.expense_date >= previousMonthStart &&
          expense.expense_date < currentMonthStart
      )
      .reduce(
        (total, expense) => total + Number(expense.amount),
        0
      );

    const netProfit = monthlyRevenue - monthlyExpenses;

    const profitMargin =
      monthlyRevenue > 0
        ? (netProfit / monthlyRevenue) * 100
        : null;

    // 8. Calculate payment alerts
    const paymentAlerts = paymentAlertsResult.data || [];

    const pendingPayments = paymentAlerts.filter(
      (payment) => payment.payment_status === "pending"
    );

    const failedPayments = paymentAlerts.filter(
      (payment) => payment.payment_status === "failed"
    );

    const pendingAmount = pendingPayments.reduce(
      (total, payment) => total + Number(payment.amount),
      0
    );

    const failedAmount = failedPayments.reduce(
      (total, payment) => total + Number(payment.amount),
      0
    );

    // 9. Prepare anonymized business snapshot
    const businessSnapshot = {
      reportingDate: today,

      membership: {
        totalMembers: membersResult.count ?? 0,
        activeMemberships: membershipsResult.count ?? 0,
        memberStatusBreakdown:
          memberStatusesResult.data ?? [],
        membershipsExpiringNext30Days:
          upcomingRenewalsResult.count ?? 0,
      },

      financials: {
        currency: "INR",
        currentMonth: {
          revenue: monthlyRevenue,
          expenses: monthlyExpenses,
          netProfit,
          profitMarginPercentage:
            profitMargin === null
              ? null
              : Number(profitMargin.toFixed(2)),
        },
        previousMonth: {
          revenue: previousMonthRevenue,
          expenses: previousMonthExpenses,
        },
      },

      collections: {
        pendingPaymentCount: pendingPayments.length,
        pendingPaymentAmount: pendingAmount,
        failedPaymentCount: failedPayments.length,
        failedPaymentAmount: failedAmount,
      },
    };

    // 10. Generate business insights
let response;

try {
  response = await generateAIText({
    instructions: `
You are GymOS Business Intelligence, an expert gym business
consultant.

Analyze the supplied anonymized gym business metrics.

Your responsibilities:

1. Identify important financial trends.
2. Highlight membership and retention risks.
3. Identify collection and payment problems.
4. Recommend practical revenue-growth opportunities.
5. Suggest actions a gym owner can take.

STRICT RULES:

- Use only the supplied data.
- Never invent numbers, trends, or business events.
- Do not claim growth or decline without comparing actual values.
- If data is insufficient, explicitly say so.
- Distinguish facts from recommendations.
- Do not claim that expiring memberships have already expired.
- Do not assume pending or failed payments will be recovered.
- Currency is INR. Use ₹ when discussing money.
- Never request personal member information.

RESPONSE FORMAT:

BUSINESS OVERVIEW
Summarize the current business position.

KEY OBSERVATIONS
Identify up to four important observations.

RISKS TO WATCH
Highlight financial or membership risks.

RECOMMENDED ACTIONS
Provide up to four specific, practical actions.

Keep the response professional, clear, and concise.
Avoid generic motivational advice.
    `,
    input: JSON.stringify(businessSnapshot),
    maxOutputTokens: 650,
  });
} catch (error) {
  const errorCode = classifyAIError(error);

  console.error("BUSINESS INSIGHTS AI PROVIDER FAILED:", {
    provider,
    errorCode,
    message:
      error instanceof Error ? error.message : "Unknown error",
  });

  await logAIUsage({
    gymId,
    userId,
    provider,
    feature: "business_insights",
    model,
    status: "failed",
    latencyMs: Date.now() - startedAt,
    errorCode,
  });

  const status =
    errorCode === "AI_RATE_LIMITED"
      ? 429
      : errorCode === "AI_AUTH_FAILED"
        ? 503
        : errorCode === "AI_TIMEOUT"
          ? 504
          : 502;

  const message =
    errorCode === "AI_RATE_LIMITED"
      ? "The AI service is temporarily rate limited. Please try again later."
      : errorCode === "AI_TIMEOUT"
        ? "The AI service took too long to respond. Please try again."
        : errorCode === "AI_AUTH_FAILED"
          ? "The AI service is not configured correctly. Please contact support."
          : "Unable to generate business insights right now.";

  return NextResponse.json(
    { error: message, code: errorCode },
    { status }
  );
}

    // 11. Log successful AI usage
    await logAIUsage({
      gymId,
      userId,
      provider: response.provider,
      feature: "business_insights",
      model: response.model,
      inputTokens: response.inputTokens,
      outputTokens: response.outputTokens,
      status: "success",
      latencyMs: Date.now() - startedAt,
    });

    // 12. Return insights and verified metrics
    return NextResponse.json({
      success: true,
      insights: response.text,
      provider: response.provider,
      model: response.model,
      snapshot: businessSnapshot,
      usage: {
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
      },
    });
  } catch (error) {
  console.error("BUSINESS INSIGHTS ERROR:", error);

  await logAIUsage({
    gymId,
    userId,
    provider,
    feature: "business_insights",
    model,
    status: "failed",
    latencyMs: Date.now() - startedAt,
    errorCode: "BUSINESS_INSIGHTS_FAILED",
  });

  return NextResponse.json(
    {
      error: "Unable to generate business insights right now.",
      code: "BUSINESS_INSIGHTS_FAILED",
    },
    { status: 500 }
  );
 }
}