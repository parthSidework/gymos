import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  readJsonBody,
  validateSameOrigin,
} from "@/lib/ai/security";
import { hashInvitationToken } from "@/lib/invitations/security";

export async function POST(request: NextRequest) {
  const originError = validateSameOrigin(request);

  if (originError) return originError;

  const bodyResult = await readJsonBody(request, 2048);

  if (!bodyResult.success) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const body = bodyResult.data;

  if (
    typeof body !== "object" ||
    body === null ||
    !("token" in body) ||
    typeof body.token !== "string" ||
    !/^[a-f0-9]{64}$/i.test(body.token)
  ) {
    return NextResponse.json(
      { error: "A valid invitation token is required." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "You must be logged in to accept an invitation." },
      { status: 401 }
    );
  }

  try {
    const admin = getSupabaseAdmin();

    const { data, error } = await admin.rpc(
      "accept_gym_employee_invitation",
      {
        p_token_hash: hashInvitationToken(body.token),
        p_user_id: user.id,
      }
    );

    if (error) {
      console.error("Invitation acceptance failed:", error.message);

      return NextResponse.json(
        { error: "Invitation could not be accepted. Check that it is valid and has not expired." },
        { status: 400 }
      );
    }

    if (
  typeof data !== "object" ||
  data === null ||
  !("success" in data) ||
  data.success !== true
) {
  return NextResponse.json(
    { error: "Invitation acceptance could not be verified." },
    { status: 400 }
  );
}

return NextResponse.json({
  success: true,
  result: data,
});
  } catch (error) {
    console.error("Invitation acceptance error:", error);

    return NextResponse.json(
      { error: "Unable to process the invitation right now." },
      { status: 500 }
    );
  }
}
