/** Reads and checks what the app sends. No Deno imports, so it can be unit tested. */
import { usesOldDailyLimits } from "../_shared/appVersion.ts";
import { type CoachModeInfo, getCoachMode } from "../_shared/coachModes.ts";
import {
  type Dialect,
  enabledCoachingLanguages,
  enabledDialects,
  getTrack,
  isTrackEnabled,
  LANGUAGE_TRACKS,
  type LanguageCode,
  type LanguageTrack,
  type LearningPathId,
  type ReadSwitch,
} from "../_shared/languages.ts";

const USER_LEVELS = new Set(["beginner", "intermediate", "advanced"]);
const MODES = new Set(["practice", "review", "explain"]);
const MAX_SESSION_GOAL_CHARS = 400;
export const MAX_REMEMBER_CHARS = 300;
export const MAX_AVOID = { questions: 5, chars: 160 };

export type UserLevel = "beginner" | "intermediate" | "advanced";
export type CoachMode = "practice" | "review" | "explain";
export type ChatMessage = { role: "user" | "assistant"; content: string };

export type CoachRequest = {
  scenarioId: string;
  learningPath: LearningPathId;
  track: LanguageTrack;
  dialect?: Dialect;
  userLevel: UserLevel;
  /** `explain` takes one phrase apart. The phrase is the last message. */
  mode: CoachMode;
  coachMode?: CoachModeInfo;
  style?: "formal" | "casual";
  /** The language for explanations. English when the app asked for one that is switched off. */
  coachingLanguage: LanguageCode;
  sessionGoal?: string;
  /** What earlier practices showed. The learner can read, change and switch this off in the app. */
  remember?: string;
  /** Recent questions from the coach, so it doesn't ask them again. */
  avoid: string[];
  includeTranslation: boolean;
  includeRomanization: boolean;
  suggestReplies: boolean;
  /** From an app version that can't sell Voxa Plus. */
  oldDailyLimits: boolean;
  /** Arabic only. */
  vowelMarks: boolean;
  messages: ChatMessage[];
};

export class ValidationError extends Error {
  readonly code: string;

  constructor(message: string, code = "invalid_payload") {
    super(message);
    this.name = "ValidationError";
    this.code = code;
  }
}

const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();

export function parseCoachRequest(raw: string, maxInputChars: number, readSwitch: ReadSwitch): CoachRequest {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ValidationError("Invalid JSON body");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new ValidationError("Body must be a JSON object");
  }

  const o = parsed as Record<string, unknown>;
  const { scenarioId, learningPath, userLevel, sessionGoal, messages } = o;
  const mode = o.mode ?? "practice";

  if (typeof scenarioId !== "string" || !scenarioId.trim()) {
    throw new ValidationError("`scenarioId` must be a non-empty string");
  }
  const track = LANGUAGE_TRACKS.find(({ id }) => id === learningPath);
  if (!track) {
    throw new ValidationError(`\`learningPath\` must be one of: ${LANGUAGE_TRACKS.map(({ id }) => id).join(" | ")}`);
  }
  if (!isTrackEnabled(track, readSwitch)) {
    throw new ValidationError(`${track.label} isn't available yet.`, "language_unavailable");
  }
  const dialects = enabledDialects(track, readSwitch);
  const dialect = o.dialect === undefined ? dialects[0] : dialects.find(({ id }) => id === o.dialect);
  if (o.dialect !== undefined && !dialect) {
    throw new ValidationError("That dialect isn't available yet.", "language_unavailable");
  }
  if (typeof userLevel !== "string" || !USER_LEVELS.has(userLevel)) {
    throw new ValidationError("`userLevel` must be one of: beginner | intermediate | advanced");
  }
  if (typeof mode !== "string" || !MODES.has(mode)) {
    throw new ValidationError("`mode` must be practice, review or explain");
  }
  if (
    sessionGoal !== undefined &&
    (typeof sessionGoal !== "string" || sessionGoal.trim().length > MAX_SESSION_GOAL_CHARS)
  ) {
    throw new ValidationError(`sessionGoal must be a string up to ${MAX_SESSION_GOAL_CHARS} characters`);
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new ValidationError("`messages` must be a non-empty array");
  }

  const normalized = messages.map((m): ChatMessage => {
    if (!m || typeof m !== "object" || Array.isArray(m)) {
      throw new ValidationError("Each message must be an object");
    }
    const { role, content } = m as Record<string, unknown>;
    if (role !== "user" && role !== "assistant") {
      throw new ValidationError("Message `role` must be user or assistant");
    }
    if (typeof content !== "string" || !content.trim()) {
      throw new ValidationError("Message `content` must be a non-empty string");
    }
    if (content.length > maxInputChars) {
      throw new ValidationError(`Message exceeds ${maxInputChars} characters`);
    }
    return { role, content: content.trim() };
  });

  const goal = typeof sessionGoal === "string" ? sessionGoal.trim() : "";
  const remember = typeof o.remember === "string" ? oneLine(o.remember).slice(0, MAX_REMEMBER_CHARS) : "";
  const avoid = (Array.isArray(o.avoid) ? o.avoid : [])
    .filter((question): question is string => typeof question === "string")
    .map((question) => oneLine(question).slice(0, MAX_AVOID.chars))
    .filter(Boolean)
    .slice(0, MAX_AVOID.questions);
  const coaching = enabledCoachingLanguages(readSwitch).find(({ code }) => code === o.coachingLanguage);

  return {
    scenarioId: scenarioId.trim(),
    learningPath: track.id,
    track,
    ...(dialect ? { dialect } : {}),
    userLevel: userLevel as UserLevel,
    mode: mode as CoachMode,
    ...(getCoachMode(o.coachMode) ? { coachMode: getCoachMode(o.coachMode) } : {}),
    ...(o.style === "formal" || o.style === "casual" ? { style: o.style } : {}),
    coachingLanguage: coaching?.code ?? "en",
    ...(goal ? { sessionGoal: goal } : {}),
    ...(remember ? { remember } : {}),
    avoid,
    includeTranslation: o.includeTranslation === true,
    includeRomanization: o.includeRomanization === true && Boolean(getTrack(track.id)?.romanization),
    suggestReplies: o.suggestReplies === true,
    oldDailyLimits: usesOldDailyLimits(o, readSwitch),
    vowelMarks: o.vowelMarks === true && track.id === "arabic",
    messages: mode === "explain" ? normalized.slice(-1) : normalized,
  };
}
