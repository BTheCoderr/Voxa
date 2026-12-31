import { normalizeModelId } from "./envNormalize.ts";

export type Provider = "groq" | "gemini";
export type Attempt = { provider: Provider; model: string };

export const DEFAULT_MODELS = {
  groq: "openai/gpt-oss-20b",
  groqBackup: "openai/gpt-oss-120b",
  gemini: "gemini-3.1-flash-lite",
};

/**
 * Models the providers have shut down. Server settings may still name one (our docs used to
 * recommend these), and every request to it would fail, so use the default instead.
 */
const RETIRED_MODELS = new Set([
  "llama-3.1-8b-instant",
  "llama-3.3-70b-versatile",
  "gemini-2.0-flash",
  "gemini-2.0-flash-001",
  "gemini-2.0-flash-lite",
  "gemini-2.0-flash-lite-001",
]);

function resolveModel(configured: string | undefined, fallback: string): string {
  let model: string;
  try {
    model = normalizeModelId(configured, fallback);
  } catch {
    console.warn(JSON.stringify({ event: "ai_coach_invalid_model_setting", using: fallback }));
    return fallback;
  }
  if (!RETIRED_MODELS.has(model)) return model;
  console.warn(JSON.stringify({ event: "ai_coach_retired_model", configured: model, using: fallback }));
  return fallback;
}

/**
 * The models to try, in order. Gemini is only a backup when GEMINI_BACKUP_ENABLED=true, because
 * Google uses content sent to its free tier to improve its products. A language that the smaller
 * model handles poorly starts with the larger one.
 */
export function planAttempts(
  getEnv: (name: string) => string | undefined,
  { preferLargerModel = false }: { preferLargerModel?: boolean } = {},
): Attempt[] {
  const has = (name: string) => Boolean(getEnv(name)?.trim());
  const groq: Attempt[] = has("GROQ_API_KEY")
    ? [
      { provider: "groq", model: resolveModel(getEnv("GROQ_MODEL"), DEFAULT_MODELS.groq) },
      { provider: "groq", model: resolveModel(getEnv("GROQ_BACKUP_MODEL"), DEFAULT_MODELS.groqBackup) },
    ]
    : [];
  if (preferLargerModel) groq.reverse();
  const gemini: Attempt[] = has("GEMINI_API_KEY")
    ? [{ provider: "gemini", model: resolveModel(getEnv("GEMINI_MODEL"), DEFAULT_MODELS.gemini) }]
    : [];

  const geminiFirst = getEnv("VOXA_AI_PROVIDER")?.trim().toLowerCase() === "gemini";
  const geminiBackup = getEnv("GEMINI_BACKUP_ENABLED")?.trim().toLowerCase() === "true";
  const plan = geminiFirst ? [...gemini, ...groq] : [...groq, ...(geminiBackup ? gemini : [])];
  return plan.filter((a, i) => plan.findIndex((b) => b.model === a.model) === i);
}
