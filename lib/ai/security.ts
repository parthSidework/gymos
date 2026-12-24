import "server-only";

import { NextRequest, NextResponse } from "next/server";

export function validateSameOrigin(
  request: NextRequest
): NextResponse | null {
  const origin = request.headers.get("origin");

  if (!origin || origin === "null") {
    return NextResponse.json(
      { error: "Request origin could not be verified." },
      { status: 403 }
    );
  }

  try {
    const requestOrigin = new URL(request.url).origin;
    const receivedOrigin = new URL(origin).origin;

    if (receivedOrigin !== requestOrigin) {
      return NextResponse.json(
        { error: "Cross-origin requests are not allowed." },
        { status: 403 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  return null;
}
export async function readJsonBody(
  request: Request,
  maxBytes: number
): Promise<
  | { success: true; data: unknown }
  | {
      success: false;
      status: 400 | 413;
      error: string;
    }
> {
  const contentType = request.headers.get("content-type") || "";

  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      success: false,
      status: 400,
      error: "Content-Type must be application/json.",
    };
  }

  const contentLength = request.headers.get("content-length");

  if (contentLength !== null) {
    const length = Number(contentLength);

    if (!Number.isSafeInteger(length) || length < 0) {
      return {
        success: false,
        status: 400,
        error: "Invalid Content-Length header.",
      };
    }

    if (length > maxBytes) {
      return {
        success: false,
        status: 413,
        error: "Request body is too large.",
      };
    }
  }

  if (!request.body) {
    return {
      success: false,
      status: 400,
      error: "Request body is required.",
    };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > maxBytes) {
        await reader.cancel();

        return {
          success: false,
          status: 413,
          error: "Request body is too large.",
        };
      }

      chunks.push(value);
    }
  } catch {
    return {
      success: false,
      status: 400,
      error: "Unable to read request body.",
    };
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;

  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const parsed = JSON.parse(new TextDecoder().decode(body));

    return {
      success: true,
      data: parsed,
    };
  } catch {
    return {
      success: false,
      status: 400,
      error: "Invalid JSON request body.",
    };
  }
}
export type AIErrorCategory =
  | "AI_RATE_LIMITED"
  | "AI_AUTH_FAILED"
  | "AI_TIMEOUT"
  | "AI_PROVIDER_UNAVAILABLE"
  | "AI_INVALID_RESPONSE"
  | "AI_REQUEST_FAILED";

export function classifyAIError(error: unknown): AIErrorCategory {
  const message =
    error instanceof Error ? error.message.toLowerCase() : "";

  const errorObject =
    typeof error === "object" && error !== null
      ? (error as Record<string, unknown>)
      : {};

  const status =
    typeof errorObject.status === "number"
      ? errorObject.status
      : typeof errorObject.statusCode === "number"
        ? errorObject.statusCode
        : undefined;

  if (
    status === 429 ||
    message.includes("quota") ||
    message.includes("resource exhausted") ||
    message.includes("rate limit")
  ) {
    return "AI_RATE_LIMITED";
  }

  if (
    status === 401 ||
    status === 403 ||
    message.includes("api key") ||
    message.includes("unauthorized") ||
    message.includes("authentication")
  ) {
    return "AI_AUTH_FAILED";
  }

  if (
    message.includes("timeout") ||
    message.includes("timed out") ||
    message.includes("abort")
  ) {
    return "AI_TIMEOUT";
  }

  if (
    status === 503 ||
    status === 502 ||
    status === 500 ||
    message.includes("unavailable") ||
    message.includes("overloaded")
  ) {
    return "AI_PROVIDER_UNAVAILABLE";
  }

  if (
    message.includes("empty response") ||
    message.includes("invalid response")
  ) {
    return "AI_INVALID_RESPONSE";
  }

  return "AI_REQUEST_FAILED";
}