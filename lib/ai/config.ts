import "server-only";

export type AIProvider = "gemini" | "openai";

export type AIConfigResult =
  | {
      success: true;
      provider: AIProvider;
      model: string;
    }
  | {
      success: false;
      code: "AI_CONFIGURATION_INVALID";
      error: string;
    };

export function getAIConfig(): AIConfigResult {
  const configuredProvider = (
    process.env.AI_PROVIDER || "gemini"
  )
    .trim()
    .toLowerCase();

  if (
    configuredProvider !== "gemini" &&
    configuredProvider !== "openai"
  ) {
    return {
      success: false,
      code: "AI_CONFIGURATION_INVALID",
      error: "Unsupported AI provider configuration.",
    };
  }

  const provider = configuredProvider as AIProvider;

  const apiKey =
    provider === "gemini"
      ? process.env.GEMINI_API_KEY
      : process.env.OPENAI_API_KEY;

  if (!apiKey?.trim()) {
    return {
      success: false,
      code: "AI_CONFIGURATION_INVALID",
      error: `The ${provider} API key is not configured.`,
    };
  }

  const configuredModel =
    provider === "gemini"
      ? process.env.GEMINI_MODEL
      : process.env.OPENAI_MODEL;

  const model = (
    configuredModel ||
    (provider === "gemini"
      ? "gemini-3.5-flash-lite"
      : "gpt-4.1-mini")
  ).trim();

  if (!model) {
    return {
      success: false,
      code: "AI_CONFIGURATION_INVALID",
      error: "AI model configuration is invalid.",
    };
  }

  return {
    success: true,
    provider,
    model,
  };
}