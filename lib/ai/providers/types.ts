import type { CoachModeId } from '@/constants/coachModes';
import type { DialectId, LanguageCode } from '@/constants/languages';
import type { CoachSkillTag } from '@/lib/progress/coachSkills';
import type { ApiLearningPath } from '@/lib/realtime/learningPath';
import type { UserLevel } from '@/lib/realtime/types';

export type ChatCoachMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type ChatCoachCorrection = {
  original: string;
  improved: string;
  explanation: string;
  /** The improved phrase in the language the learner gets explanations in. */
  meaning?: string;
};

export type PhraseBreakdown = {
  translation: string;
  parts: { text: string; meaning: string; romanized?: string }[];
  grammar: string;
};

export type SessionCoachReview = {
  headline: string;
  strength: string;
  strengthTag: CoachSkillTag;
  focus: string;
  focusTag: CoachSkillTag;
  nextMission: string;
  suggestedScenarioId: string;
};

export type ChatCoachRequest = {
  scenarioId: string;
  learningPath: ApiLearningPath;
  userLevel: UserLevel;
  /** `explain` takes the last message apart instead of continuing the conversation. */
  mode?: 'practice' | 'review' | 'explain';
  sessionGoal?: string;
  dialect?: DialectId;
  coachMode?: CoachModeId;
  style?: 'formal' | 'casual';
  /** The language for explanations and translations. The server uses English without it. */
  coachingLanguage?: LanguageCode;
  includeTranslation?: boolean;
  includeRomanization?: boolean;
  suggestReplies?: boolean;
  vowelMarks?: boolean;
  /** What earlier practices showed. */
  remember?: string;
  /** Questions the coach asked recently, so it doesn't ask them again. */
  avoid?: string[];
  messages: ChatCoachMessage[];
};

export type ChatCoachResponse = {
  reply: string;
  corrections: ChatCoachCorrection[];
  encouragement: string;
  /** Absent when it wasn't asked for, and when the server didn't send a usable one. */
  replyTranslation?: string;
  replyRomanized?: string;
  suggestedReplies?: string[];
  breakdown?: PhraseBreakdown;
  /** The language the server really used for explanations. */
  coachingLanguage?: LanguageCode;
  review?: SessionCoachReview;
  /** Present when Edge Function includes `_meta.providerUsed`. */
  providerUsed?: string;
  /** Present when Edge Function includes `_meta.usedFallback`. */
  usedFallback?: boolean;
};
