/** Reads what a model returned. Shared by both providers and free of Deno imports for unit tests. */
import { readReplyHelp } from "./replyHelp.ts";
import type { ChatCoachResponse, CoachSkillTag, PhraseBreakdown } from "./providers/types.ts";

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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function readBreakdown(value: unknown): PhraseBreakdown | undefined {
  if (!isRecord(value)) return undefined;
  const parts = (Array.isArray(value.parts) ? value.parts : [])
    .filter(isRecord)
    .map((part) => ({ text: text(part.text), meaning: text(part.meaning), romanized: text(part.romanized) || undefined }))
    .filter((part) => part.text && part.meaning)
    .slice(0, 16);
  return parts.length ? { parts, grammar: text(value.grammar) } : undefined;
}

/** Throws when there is no usable answer, so a broken one is never shown or counted against anyone. */
export function parseCoachJson(raw: string, mode: string = "practice"): ChatCoachResponse {
  const trimmed = raw.trim();
  const jsonBlock = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const parsed: unknown = JSON.parse(jsonBlock ? jsonBlock[1]!.trim() : trimmed);
  if (!isRecord(parsed)) throw new Error("Coach response was not a JSON object");

  const reply = text(parsed.reply);
  if (!reply) throw new Error("Coach response missing reply");

  if (mode === "explain") {
    const breakdown = readBreakdown(parsed.breakdown);
    if (!breakdown) throw new Error("Coach response missing breakdown");
    return { reply, corrections: [], encouragement: "", breakdown };
  }

  const corrections = (Array.isArray(parsed.corrections) ? parsed.corrections : [])
    .filter(isRecord)
    .map((c) => ({
      original: text(c.original),
      improved: text(c.improved),
      explanation: text(c.explanation),
      ...(text(c.meaning) ? { meaning: text(c.meaning) } : {}),
    }))
    .filter((c) => c.original || c.improved);

  const review = isRecord(parsed.review) ? parsed.review : null;
  const complete =
    review && [review.headline, review.strength, review.focus, review.nextMission, review.suggestedScenarioId].every(text);

  return {
    reply,
    ...readReplyHelp(parsed, reply),
    corrections,
    encouragement: text(parsed.encouragement),
    ...(complete
      ? {
        review: {
          headline: text(review.headline),
          strength: text(review.strength),
          strengthTag: parseSkillTag(review.strengthTag, "conversation_flow"),
          focus: text(review.focus),
          focusTag: parseSkillTag(review.focusTag, "natural_phrasing"),
          nextMission: text(review.nextMission),
          suggestedScenarioId: text(review.suggestedScenarioId),
        },
      }
      : {}),
  };
}
