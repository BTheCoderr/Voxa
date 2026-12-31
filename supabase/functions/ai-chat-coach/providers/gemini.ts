import { normalizeProviderSecretOrThrow } from "../envNormalize.ts";
import { readReplyHelp } from "../replyHelp.ts";
import type { ChatCoachResponse, CoachProviderParams, CoachSkillTag } from "./types.ts";

const COACH_SKILL_TAGS = new Set<CoachSkillTag>([
  "clarity",
  "grammar",
  "vocabulary",
  "fluency",
  "natural_phrasing",
  "professional_tone",
  "response_building",
  "conversation_flow",
  "conciseness",
  "politeness",
]);

function parseSkillTag(value: unknown, fallback: CoachSkillTag): CoachSkillTag {
  return typeof value === "string" && COACH_SKILL_TAGS.has(value as CoachSkillTag)
    ? (value as CoachSkillTag)
    : fallback;
}

export type { CoachProviderParams };

function parseCoachJson(raw: string): ChatCoachResponse {
  const trimmed = raw.trim();
  const jsonBlock = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const text = jsonBlock ? jsonBlock[1]!.trim() : trimmed;
  const parsed = JSON.parse(text) as Record<string, unknown>;

  const reply = typeof parsed.reply === "string" ? parsed.reply : "";
  const encouragement = typeof parsed.encouragement === "string" ? parsed.encouragement : "";
  const correctionsRaw = Array.isArray(parsed.corrections) ? parsed.corrections : [];
  const reviewRaw =
    parsed.review && typeof parsed.review === "object" && !Array.isArray(parsed.review)
      ? (parsed.review as Record<string, unknown>)
      : null;

  const corrections = correctionsRaw
    .filter((c): c is Record<string, unknown> => c && typeof c === "object")
    .map((c) => ({
      original: typeof c.original === "string" ? c.original : "",
      improved: typeof c.improved === "string" ? c.improved : "",
      explanation: typeof c.explanation === "string" ? c.explanation : "",
    }))
    .filter((c) => c.original || c.improved);

  if (!reply) {
    throw new Error("Gemini response missing reply");
  }

  const review =
    reviewRaw &&
    typeof reviewRaw.headline === "string" &&
    typeof reviewRaw.strength === "string" &&
    typeof reviewRaw.focus === "string" &&
    typeof reviewRaw.nextMission === "string" &&
    typeof reviewRaw.suggestedScenarioId === "string"
      ? {
          headline: reviewRaw.headline.trim(),
          strength: reviewRaw.strength.trim(),
          strengthTag: parseSkillTag(reviewRaw.strengthTag, "conversation_flow"),
          focus: reviewRaw.focus.trim(),
          focusTag: parseSkillTag(reviewRaw.focusTag, "natural_phrasing"),
          nextMission: reviewRaw.nextMission.trim(),
          suggestedScenarioId: reviewRaw.suggestedScenarioId.trim(),
        }
      : undefined;

  return {
    reply,
    ...readReplyHelp(parsed, reply),
    corrections,
    encouragement: encouragement || "Nice effort — keep going.",
    ...(review ? { review } : {}),
  };
}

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
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini returned empty content");
  }

  return parseCoachJson(text);
}
