import "server-only";

import {
  createHmac,
  timingSafeEqual,
} from "crypto";

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string
): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!webhookSecret || !signature) {
    return false;
  }

  try {
    // SHA-256 hexadecimal signatures must contain exactly 64 characters.
    if (!/^[a-fA-F0-9]{64}$/.test(signature)) {
      return false;
    }

    const expectedSignature = createHmac(
      "sha256",
      webhookSecret
    )
      .update(rawBody)
      .digest("hex");

    const expectedBuffer = Buffer.from(
      expectedSignature,
      "hex"
    );

    const receivedBuffer = Buffer.from(
      signature,
      "hex"
    );

    if (
      expectedBuffer.length !== 32 ||
      receivedBuffer.length !== 32
    ) {
      return false;
    }

    return timingSafeEqual(
      expectedBuffer,
      receivedBuffer
    );
  } catch {
    return false;
  }
}