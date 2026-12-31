/**
 * When French uses “vous” and when “tu”. The app picks the first line with it and the server tells the
 * coach, so both stay in one register. Keep it free of imports.
 */
export type FrenchRegister = "vous" | "tu";

/** People who know each other, or are getting to know each other. Everyone else starts with “vous”. */
const CASUAL_SCENARIOS = ["small_talk", "dating", "difficult_conversation"];

/** What the learner chose in Coach settings wins over the usual register of the scene. */
export function frenchRegister(scenarioId: string, style?: string | null): FrenchRegister {
  if (style === "formal") return "vous";
  if (style === "casual") return "tu";
  return CASUAL_SCENARIOS.includes(scenarioId) ? "tu" : "vous";
}

const word = (list: string) => new RegExp(`(?<![\\p{L}’'])(?<!rendez-)(?:${list})(?![\\p{L}])`, "iu");
const TU = word("tu|te|toi|ton|ta|tes|t[’'](?=\\p{L})\\p{L}+");
const VOUS = word("vous|votre|vos");
/** People quote the other form to explain it, and “vous” is also the plural of “tu”. */
const QUOTED = /[«“"][^»”"]*[»”"]/gu;

/**
 * The register a line really uses. Null when it shows neither, or both. “Vous” can also mean several
 * people, so a finding is a hint for tests and logs, never a reason to reject a reply.
 */
export function detectRegister(text: string): FrenchRegister | null {
  const plain = text.replace(QUOTED, " ");
  const tu = TU.test(plain);
  const vous = VOUS.test(plain);
  return tu === vous ? null : tu ? "tu" : "vous";
}
