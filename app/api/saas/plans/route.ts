import { connection, NextResponse } from "next/server";
import { getAuthenticatedGymContext } from "@/lib/ai/auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  await connection();

  const auth = await getAuthenticatedGymContext(["owner"]);

  if (!auth.success) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const supabase = getSupabaseAdmin() as any;

    const { data, error } = await supabase
      .from("saas_plans")
      .select(
        "id, name, slug, description, monthly_price_paise, yearly_price_paise, currency, limits, features, trial_days, is_active, display_order"
      )
      .order("display_order", { ascending: true });

    if (error) {
      console.error("SAAS PLANS FETCH ERROR:", error.message);

      return NextResponse.json(
        { error: "Unable to retrieve GymOS plans." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        plans: data ?? [],
        billingEnabled: process.env.SAAS_BILLING_ENABLED === "true",
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("SAAS PLANS API ERROR:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
