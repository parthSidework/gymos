import "server-only";

import { getGeminiClient } from "@/lib/ai/gemini";
import { getOpenAIClient } from "@/lib/ai/client";
import { getAIConfig, type AIProvider } from "@/lib/ai/config";

export type { AIProvider };

export type AIResponse = {
  text: string;
  provider: AIProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
};

export async function generateAIText(params: {
  instructions: string;
  input: string;
  maxOutputTokens?: number;
}): Promise<AIResponse> {
  const config = getAIConfig();

  if (!config.success) {
    throw new Error(config.code);
  }

  const { provider, model } = config;

  if (provider === "gemini") {
    const client = getGeminiClient();

    const response = await client.models.generateContent({
      model,
      contents: params.input,
      config: {
        systemInstruction: params.instructions,
        maxOutputTokens: params.maxOutputTokens ?? 500,
      },
    });

    const text = response.text?.trim();

    if (!text) {
      throw new Error("Gemini returned an empty response.");
    }

    return {
      text,
      provider,
      model,
      inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
      outputTokens:
        response.usageMetadata?.candidatesTokenCount ?? 0,
    };
  }

  const client = getOpenAIClient();

  const response = await client.responses.create({
    model,
    instructions: params.instructions,
    input: params.input,
    max_output_tokens: params.maxOutputTokens ?? 500,
  });

  const text = response.output_text?.trim();

  if (!text) {
    throw new Error("OpenAI returned an empty response.");
  }

  return {
    text,
    provider,
    model,
    inputTokens: response.usage?.input_tokens ?? 0,
    outputTokens: response.usage?.output_tokens ?? 0,
  };
}