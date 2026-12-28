import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedGymContext } from "@/lib/ai/auth";
import { validateSameOrigin } from "@/lib/ai/security";
import { createClient } from "@/lib/supabase/server";
import { checkFeatureAccess } from "@/lib/saas/entitlements";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET: Retrieve one conversation and its messages.
export async function GET(
  _request: NextRequest,
  { params }: RouteContext
) {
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

  const { id } = await params;

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    return NextResponse.json(
      { error: "Invalid conversation ID." },
      { status: 400 }
    );
  }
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

    const { data: conversation, error: conversationError } =
      await supabase
        .from("ai_conversations")
        .select(
          "id, title, summary, created_at, updated_at, last_message_at"
        )
        .eq("id", id)
        .eq("gym_id", auth.context.gymId)
        .eq("user_id", auth.context.userId)
        .maybeSingle();

    if (conversationError) {
      console.error(
        "AI CONVERSATION FETCH ERROR:",
        conversationError.message
      );

      return NextResponse.json(
        { error: "Unable to retrieve conversation." },
        { status: 500 }
      );
    }

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    const { data: messages, error: messagesError } =
      await supabase
        .from("ai_conversation_messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", id)
        .eq("gym_id", auth.context.gymId)
        .eq("user_id", auth.context.userId)
        .order("created_at", { ascending: true })
        .limit(200);

    if (messagesError) {
      console.error(
        "AI MESSAGE FETCH ERROR:",
        messagesError.message
      );

      return NextResponse.json(
        { error: "Unable to retrieve conversation messages." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      conversation,
      messages: messages ?? [],
    });
  } catch (error) {
    console.error("AI CONVERSATION FETCH ERROR:", error);

    return NextResponse.json(
      { error: "Unable to retrieve conversation." },
      { status: 500 }
    );
  }
}


// DELETE: Delete conversation and automatically cascade messages.
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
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

  const { id } = await params;

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    return NextResponse.json(
      { error: "Invalid conversation ID." },
      { status: 400 }
    );
  }

  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("ai_conversations")
      .delete()
      .eq("id", id)
      .eq("gym_id", auth.context.gymId)
      .eq("user_id", auth.context.userId)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error(
        "AI CONVERSATION DELETE ERROR:",
        error.message
      );

      return NextResponse.json(
        { error: "Unable to delete conversation." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Conversation deleted successfully.",
    });
  } catch (error) {
    console.error("AI CONVERSATION DELETE ERROR:", error);

    return NextResponse.json(
      { error: "Unable to delete conversation." },
      { status: 500 }
    );
  }
}