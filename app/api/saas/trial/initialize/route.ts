import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedGymContext } from "@/lib/ai/auth";
import { validateSameOrigin } from "@/lib/ai/security";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  // 1. Verify request origin.
  const originError = validateSameOrigin(request);

  if (originError) {
    return originError;
  }

  // 2. Keep trial initialization disabled until official launch.
  if (process.env.SAAS_BILLING_ENABLED !== "true") {
    return NextResponse.json(
      { error: "GymOS SaaS billing is not currently available." },
      { status: 403 }
    );
  }

  // 3. Authenticate the gym owner.
  const auth = await getAuthenticatedGymContext(["owner"]);

  if (!auth.success) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status }
    );
  }

  try {
    // 4. Use the trusted server-side admin client.
    const supabaseAdmin = getSupabaseAdmin();

    // 5. Initialize the trial using server-verified identities.
    const initializeTrialRpc = supabaseAdmin.rpc as unknown as (
  functionName: string,
  args: {
    p_gym_id: string;
    p_actor_user_id: string;
  }
) => Promise<{
  data: string | null;
  error: { message: string } | null;
}>;

const { data, error } = await initializeTrialRpc(
  "initialize_gymos_trial",
  {
    p_gym_id: auth.context.gymId,
    p_actor_user_id: auth.context.userId,
  }
);

    if (error) {
      console.error("SAAS TRIAL INITIALIZATION ERROR:", error.message);

      if (
        error.message.includes("already has a current subscription")
      ) {
        return NextResponse.json(
          { error: "Your gym already has an active subscription or trial." },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { error: "Unable to initialize your GymOS trial." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Your GymOS trial has been initialized.",
        subscriptionId: data,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("SAAS TRIAL API ERROR:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}