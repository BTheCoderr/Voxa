import { normalizeProviderSecretOrThrow } from "../envNormalize.ts";
import { parseCoachJson } from "../parseCoach.ts";
import type { ChatCoachResponse, CoachProviderParams } from "./types.ts";

export type { CoachProviderParams };

export async function callGeminiCoach(
  params: CoachProviderParams,
  apiKey: string,
  model: string,
): Promise<ChatCoachResponse> {
  const key = normalizeProviderSecretOrThrow(apiKey, "GEMINI_API_KEY");
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;

  const contents = params.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: params.systemPrompt }] },
        contents,
        generationConfig: {
          maxOutputTokens: params.maxOutputTokens,
          responseMimeType: "application/json",
        },
      }),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/valid ByteString|Failed to construct Request|headers of RequestInit/i.test(msg)) {
      throw new Error(
        "Malformed GEMINI_API_KEY: value contains characters invalid for HTTP headers",
      );
    }
    throw e;
  }

  const raw = await res.text();
  if (!res.ok) {
    throw new Error(`Gemini error ${res.status}: ${raw.slice(0, 240)}`);
  }

  const data = JSON.parse(raw) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini returned empty content");
  }

  params.onTokens?.(data.usageMetadata?.promptTokenCount ?? 0, data.usageMetadata?.candidatesTokenCount ?? 0);
  return parseCoachJson(text, params.mode);
}
