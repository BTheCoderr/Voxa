import { buildGroqAuthorizationHeader, normalizeProviderSecretOrThrow } from "../envNormalize.ts";
import { parseCoachJson } from "../parseCoach.ts";
import type { ChatCoachResponse, CoachProviderParams } from "./types.ts";

const REASONING_HEADROOM_TOKENS = 512;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export async function callGroqCoach(
  params: CoachProviderParams,
  apiKey: string,
  model: string,
): Promise<ChatCoachResponse> {
  const key = normalizeProviderSecretOrThrow(apiKey, "GROQ_API_KEY");
  const messages = [
    { role: "system" as const, content: params.systemPrompt },
    ...params.messages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ];

  const reasons = model.startsWith("openai/gpt-oss");
  let res: Response;
  try {
    res = await fetch(GROQ_URL, {
      method: "POST",
      headers: buildGroqAuthorizationHeader(key),
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.75,
        // Reasoning counts toward the limit, so without headroom the JSON reply can be cut off.
        max_completion_tokens: params.maxOutputTokens + (reasons ? REASONING_HEADROOM_TOKENS : 0),
        ...(reasons ? { reasoning_effort: "low", include_reasoning: false } : {}),
        response_format: { type: "json_object" },
      }),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/valid ByteString|Failed to construct Request|headers of RequestInit/i.test(msg)) {
      throw new Error(
        "Malformed GROQ_API_KEY: value contains characters invalid for HTTP headers",
      );
    }
    throw e;
  }

  const raw = await res.text();
  if (!res.ok) {
    throw new Error(`Groq error ${res.status}: ${raw.slice(0, 240)}`);
  }

  const data = JSON.parse(raw) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("Groq returned empty content");
  }

  params.onTokens?.(data.usage?.prompt_tokens ?? 0, data.usage?.completion_tokens ?? 0);
  return parseCoachJson(text, params.mode);
}
