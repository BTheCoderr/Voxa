import type { LanguageTrack } from './languages';

export type ScenarioId =
  | 'job_interview'
  | 'business_meeting'
  | 'networking'
  | 'small_talk'
  | 'airport'
  | 'restaurant'
  | 'customer_support'
  | 'travel'
  | 'dating'
  | 'difficult_conversation'
  | 'custom';

/** A learning path as the app saves it. `lib/languages/available.ts` says which ones a build offers. */
export type LaunchLanguage = LanguageTrack['appId'];
export type ScenarioTopic = 'work' | 'travel' | 'social';
export type ScenarioDifficulty = 'Starter' | 'Intermediate' | 'Challenge';

export type Scenario = {
  id: ScenarioId;
  title: string;
  subtitle: string;
  durationMin: number;
  focus: string;
  mission: string;
  difficulty: ScenarioDifficulty;
  topic: ScenarioTopic;
};

export const SCENARIO_TOPICS: { id: ScenarioTopic; label: string }[] = [
  { id: 'work', label: 'Work' },
  { id: 'travel', label: 'Travel' },
  { id: 'social', label: 'Social' },
];

export const SCENARIOS: Scenario[] = [
  {
    id: 'job_interview',
    title: 'Job interview',
    subtitle: 'Answer clearly, stay composed, steer the narrative.',
    durationMin: 6,
    focus: 'Clear answers',
    mission: 'Practice a concise introduction, one accomplishment story, and one confident follow-up answer.',
    difficulty: 'Challenge',
    topic: 'work',
  },
  {
    id: 'business_meeting',
    title: 'Business meeting',
    subtitle: 'Agree, disagree politely, and keep momentum.',
    durationMin: 7,
    focus: 'Professional tone',
    mission: 'Make one point, disagree once without sounding harsh, and close with a clear next step.',
    difficulty: 'Challenge',
    topic: 'work',
  },
  {
    id: 'networking',
    title: 'Networking',
    subtitle: 'Warm intros, smooth follow-ups, graceful exits.',
    durationMin: 5,
    focus: 'Conversation flow',
    mission: 'Open naturally, ask two useful follow-ups, and exit the conversation without an awkward stop.',
    difficulty: 'Intermediate',
    topic: 'work',
  },
  {
    id: 'small_talk',
    title: 'Small talk',
    subtitle: 'Light, kind chat that builds rapport.',
    durationMin: 4,
    focus: 'Natural rhythm',
    mission: 'Keep a casual conversation moving for a few turns without overthinking every sentence.',
    difficulty: 'Starter',
    topic: 'social',
  },
  {
    id: 'airport',
    title: 'Airport',
    subtitle: 'Check-in, security, gates — fewer panicked pauses.',
    durationMin: 5,
    focus: 'Quick responses',
    mission: 'Handle a check-in problem, ask for clarification, and confirm the next step under light pressure.',
    difficulty: 'Intermediate',
    topic: 'travel',
  },
  {
    id: 'restaurant',
    title: 'Restaurant',
    subtitle: 'Orders, allergies, and splitting the bill calmly.',
    durationMin: 5,
    focus: 'Everyday confidence',
    mission: 'Order, make one change politely, and handle a follow-up question without switching out of the conversation.',
    difficulty: 'Starter',
    topic: 'travel',
  },
  {
    id: 'customer_support',
    title: 'Customer support',
    subtitle: 'De-escalate, clarify, and fix with empathy.',
    durationMin: 6,
    focus: 'Calm under pressure',
    mission: 'Clarify the problem, acknowledge frustration, and explain a solution in a calm, structured way.',
    difficulty: 'Challenge',
    topic: 'work',
  },
  {
    id: 'travel',
    title: 'Travel conversations',
    subtitle: 'Hotels, directions, and polite asks on the road.',
    durationMin: 5,
    focus: 'Useful phrases',
    mission: 'Ask for help, clarify one detail, and repeat back information so you know you understood it.',
    difficulty: 'Starter',
    topic: 'travel',
  },
  {
    id: 'dating',
    title: 'Dating conversations',
    subtitle: 'Playful, respectful chemistry without the cringe.',
    durationMin: 6,
    focus: 'Tone & spontaneity',
    mission: 'Keep the exchange light, ask a real follow-up, and respond naturally instead of rehearsing the “perfect” line.',
    difficulty: 'Intermediate',
    topic: 'social',
  },
  {
    id: 'difficult_conversation',
    title: 'Difficult conversation',
    subtitle: 'Say the hard thing clearly and kindly.',
    durationMin: 7,
    focus: 'Calm and clear',
    mission: 'Say what happened, how it affected you, and one thing you are asking for, without blaming.',
    difficulty: 'Challenge',
    topic: 'social',
  },
];

/** Built around what someone describes on the Prepare screen, so it isn't listed with the others. */
export const CUSTOM_SCENARIO: Scenario = {
  id: 'custom',
  title: 'Your situation',
  subtitle: 'A practice built around what you describe.',
  durationMin: 6,
  focus: 'Your own moment',
  mission: 'Practice how you want to start, one hard question, and how you want to end.',
  difficulty: 'Intermediate',
  topic: 'social',
};

export function getScenario(id: ScenarioId): Scenario | undefined {
  return id === CUSTOM_SCENARIO.id ? CUSTOM_SCENARIO : SCENARIOS.find((s) => s.id === id);
}
