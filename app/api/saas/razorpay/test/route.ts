import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedGymContext } from "@/lib/ai/auth";
import { validateSameOrigin } from "@/lib/ai/security";
import { getRazorpayClient } from "@/lib/razorpay/server";

export async function POST(request: NextRequest) {
  // Verify request origin.
  const originError = validateSameOrigin(request);

  if (originError) {
    return originError;
  }

  // Only gym owners can test the connection.
  const auth = await getAuthenticatedGymContext(["owner"]);

  if (!auth.success) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const keyId = process.env.RAZORPAY_KEY_ID;

    // Never allow live credentials in this test endpoint.
    if (!keyId?.startsWith("rzp_test_")) {
      return NextResponse.json(
        { error: "Razorpay Test Mode credentials are required." },
        { status: 400 }
      );
    }

    const razorpay = getRazorpayClient();

    // Read-only API call. Does not create a payment.
    await razorpay.plans.all({ count: 1 });

    return NextResponse.json({
      success: true,
      connected: true,
      mode: "test",
      message: "Razorpay connection verified successfully.",
    });
  } catch (error) {
    console.error("RAZORPAY CONNECTION TEST FAILED:", error);

    return NextResponse.json(
      {
        success: false,
        connected: false,
        error: "Unable to connect to Razorpay. Check server configuration.",
      },
      { status: 502 }
    );
  }
}