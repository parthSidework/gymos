import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

async function handleExpiry(request: Request) {
  await connection();

  if (process.env.SAAS_BILLING_ENABLED !== "true") {
    return NextResponse.json(
      { success: false, error: "GymOS SaaS billing is disabled." },
      { status: 503 }
    );
  }

  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.rpc(
      "process_gymos_subscription_expiry"
    );

    if (error) {
      console.error("GymOS subscription expiry failed:", error.message);

      return NextResponse.json(
        { success: false, error: "Subscription expiry processing failed." },
        { status: 500 }
      );
    }

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GymOS expiry endpoint error:", error);

    return NextResponse.json(
      { success: false, error: "Internal server error." },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return handleExpiry(request);
}

export async function POST(request: Request) {
  return handleExpiry(request);
}