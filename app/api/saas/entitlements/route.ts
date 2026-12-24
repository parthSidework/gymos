import { connection, NextResponse } from "next/server";
import { getAuthenticatedGymContext } from "@/lib/ai/auth";
import {
  getGymEntitlements,
  getResourceUsage,
  checkFeatureLevel,
} from "@/lib/saas/entitlements";

export async function GET() {
  await connection();

  try {
    const auth = await getAuthenticatedGymContext(["owner", "admin"]);

    if (!auth.success) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const gymId = auth.context.gymId;

    const [
      entitlements,
      usage,
      basicAnalytics,
      advancedAnalytics,
    ] = await Promise.all([
      getGymEntitlements(gymId),
      getResourceUsage(gymId),
      checkFeatureLevel(gymId, "business_analytics", "basic"),
      checkFeatureLevel(gymId, "business_analytics", "advanced"),
    ]);

    return NextResponse.json(
      {
        success: true,
        billingEnabled: entitlements.billingEnabled,
        grandfathered: entitlements.grandfathered,
        subscriptionStatus: entitlements.subscriptionStatus,
        readOnly: entitlements.readOnly,
        accessAllowed: entitlements.accessAllowed,
        plan: entitlements.plan,
        limits: entitlements.limits,
        usage,
        features: entitlements.features,
        trialEndsAt: entitlements.trialEndsAt,
        currentPeriodEnd: entitlements.currentPeriodEnd,
        gracePeriodEndsAt: entitlements.gracePeriodEndsAt,
        analytics: {
          basic: basicAnalytics.allowed,
          advanced: advancedAnalytics.allowed,
        },
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error(
      "SaaS entitlement API error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Unable to verify subscription entitlements." },
      { status: 500 }
    );
  }
}
