import type { LaunchLanguage, ScenarioId } from '../scenarios.ts';
import type { UserLevel } from '../../lib/realtime/types';

export type GuideExample = {
  text: string;
  /** What it means. In Business English, when to say it. */
  means: string;
  /** Pinyin, one syllable for each character, with the tones as they are spoken. */
  roman?: string;
};

export type GuideQuestion = {
  ask: string;
  options: string[];
  /** Position of the right option. */
  answer: number;
  /** Shown after any answer, right or wrong. */
  why: string;
};

/** One idea taught from start to finish. Written in English. */
export type Guide = {
  id: string;
  language: LaunchLanguage;
  level: UserLevel;
  title: string;
  /** The question a learner would ask. */
  question: string;
  minutes: number;
  /** How it works and why, one idea in each paragraph. */
  explain: string[];
  /** The pattern to remember. */
  pattern: { when: string; say: string }[];
  examples: GuideExample[];
  mistakes: { wrong: string; right: string; why: string }[];
  check: GuideQuestion[];
  /** The conversation where it gets used, and the task for the coach. */
  scenarioId: ScenarioId;
  mission: string;
};
