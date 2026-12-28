import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedGymContext } from "@/lib/ai/auth";
import {
  readJsonBody,
  validateSameOrigin,
} from "@/lib/ai/security";

import { createClient } from "@/lib/supabase/server";
import { checkFeatureAccess } from "@/lib/saas/entitlements";

// GET: Retrieve the authenticated user's conversations.
export async function GET() {
  const auth = await getAuthenticatedGymContext([
    "owner",
    "admin",
  ]);

  if (!auth.success) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status }
    );
  }

  // Enforce AI access before retrieving conversations.
  try {
    const entitlement = await checkFeatureAccess(
      auth.context.gymId,
      "ai_assistant"
    );

    if (!entitlement.allowed) {
      return NextResponse.json(
        {
          error: "AI Assistant is unavailable under your current subscription.",
          code: "FEATURE_NOT_AVAILABLE",
        },
        { status: 403 }
      );
    }
  } catch (error) {
    console.error(
      "AI conversation entitlement verification failed:",
      error
    );

    return NextResponse.json(
      { error: "Unable to verify subscription access." },
      { status: 503 }
    );
  }

  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("ai_conversations")
      .select(
        "id, title, summary, created_at, updated_at, last_message_at"
      )
      .eq("gym_id", auth.context.gymId)
      .eq("user_id", auth.context.userId)
      .order("last_message_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error(
        "AI CONVERSATION LIST ERROR:",
        error.message
      );

      return NextResponse.json(
        { error: "Unable to retrieve conversations." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      conversations: data ?? [],
    });
  } catch (error) {
    console.error("AI CONVERSATION LIST ERROR:", error);

    return NextResponse.json(
      { error: "Unable to retrieve conversations." },
      { status: 500 }
    );
  }
}


// POST: Create a new conversation.
export async function POST(request: NextRequest) {
  const originError = validateSameOrigin(request);

  if (originError) {
    return originError;
  }

  const auth = await getAuthenticatedGymContext([
    "owner",
    "admin",
  ]);

  if (!auth.success) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status }
    );
  }
    // Enforce AI access before creating a conversation.
  try {
    const entitlement = await checkFeatureAccess(
      auth.context.gymId,
      "ai_assistant"
    );

    if (!entitlement.allowed) {
      return NextResponse.json(
        {
          error: "AI Assistant is unavailable under your current subscription.",
          code: "FEATURE_NOT_AVAILABLE",
        },
        { status: 403 }
      );
    }
  } catch (error) {
    console.error("AI conversation entitlement verification failed:", error);

    return NextResponse.json(
      { error: "Unable to verify subscription access." },
      { status: 503 }
    );
  }

  const parsedBody = await readJsonBody(request, 1024);

  if (!parsedBody.success) {
    return NextResponse.json(
      { error: parsedBody.error },
      { status: parsedBody.status }
    );
  }

  const body = parsedBody.data;

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const requestedTitle = (
    body as Record<string, unknown>
  ).title;

  if (
    requestedTitle !== undefined &&
    (
      typeof requestedTitle !== "string" ||
      requestedTitle.trim().length < 1 ||
      requestedTitle.trim().length > 120
    )
  ) {
    return NextResponse.json(
      { error: "Invalid conversation title." },
      { status: 400 }
    );
  }

  const title =
    typeof requestedTitle === "string"
      ? requestedTitle.trim()
      : "New conversation";

  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("ai_conversations")
      .insert({
        gym_id: auth.context.gymId,
        user_id: auth.context.userId,
        title,
      })
      .select(
        "id, title, summary, created_at, updated_at, last_message_at"
      )
      .single();

    if (error) {
      console.error(
        "AI CONVERSATION CREATE ERROR:",
        error.message
      );

      return NextResponse.json(
        { error: "Unable to create conversation." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        conversation: data,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("AI CONVERSATION CREATE ERROR:", error);

    return NextResponse.json(
      { error: "Unable to create conversation." },
      { status: 500 }
    );
  }
}