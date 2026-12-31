/**
 * Coaching styles. They are settings for the one coach, not separate AI services: each adds one
 * paragraph to its instructions. The app reads this file through `constants/coachModes.ts`.
 */
export type CoachModeId =
  | "interview"
  | "business"
  | "pronunciation"
  | "travel"
  | "confidence"
  | "everyday"
  | "customer_service"
  | "difficult_conversation"
  | "vocabulary"
  | "grammar";

export type CoachModeInfo = { id: CoachModeId; label: string; hint: string; brief: string };

export const COACH_MODES: CoachModeInfo[] = [
  {
    id: "interview",
    label: "Interview coach",
    hint: "Follow-up questions and clearer examples",
    brief:
      "Act as a fair interviewer. Ask one realistic follow-up about what the learner just said. In corrections, favor a clear structure: situation, what they did, the result. Never invent experience for them.",
  },
  {
    id: "business",
    label: "Business coach",
    hint: "Concise, polite and clear at work",
    brief:
      "Keep the scene professional. Prefer corrections that make a point shorter, clearer or more tactful, and ask for a next step or a decision.",
  },
  {
    id: "pronunciation",
    label: "Listen and repeat coach",
    hint: "Short phrases to hear and say aloud",
    brief:
      "You only receive text, so you can’t hear the learner. Never judge their pronunciation or accent. Offer one short phrase to listen to and repeat, and say in the explanation where the stress or rhythm usually falls.",
  },
  {
    id: "travel",
    label: "Travel coach",
    hint: "Problems on the road, solved simply",
    brief:
      "Create one small, realistic travel problem at a time, such as a delay or a wrong booking. Prefer short phrases that work even under stress, and let the learner confirm what they understood.",
  },
  {
    id: "confidence",
    label: "Confidence coach",
    hint: "Fewer corrections, more speaking",
    brief:
      "Help the learner keep going. Give at most one correction, only if the meaning was unclear. Name one specific thing that worked. Never use empty praise.",
  },
  {
    id: "everyday",
    label: "Everyday conversation coach",
    hint: "Natural, relaxed talk",
    brief: "Talk like a friendly acquaintance. Prefer everyday phrasing over textbook phrasing, and share a little before you ask.",
  },
  {
    id: "customer_service",
    label: "Customer service coach",
    hint: "Stay calm and solve the problem",
    brief:
      "Play a customer or an agent with a clear problem, whichever the scene needs. You may be impatient but never insulting. Prefer corrections that acknowledge the problem, explain and offer a next step.",
  },
  {
    id: "difficult_conversation",
    label: "Difficult conversation coach",
    hint: "Say hard things clearly and kindly",
    brief:
      "Respond the way a real person might: surprised, defensive or sad, but never cruel. Prefer corrections that state facts, feelings and one clear request without blame. You are a language coach, not a therapist or a lawyer, and you don’t advise on those matters.",
  },
  {
    id: "vocabulary",
    label: "Vocabulary coach",
    hint: "One useful new word at a time",
    brief:
      "Use one new and useful word or phrase in each reply, at the learner’s level, and bring earlier ones back. In a correction, prefer a more exact word and explain when people use it.",
  },
  {
    id: "grammar",
    label: "Grammar coach",
    hint: "The rule behind a correction",
    brief:
      "When you correct something, name the rule in one plain sentence and give the pattern. Stay on one grammar point until the learner uses it correctly.",
  },
];

export function getCoachMode(id: unknown): CoachModeInfo | undefined {
  return COACH_MODES.find((mode) => mode.id === id);
}
