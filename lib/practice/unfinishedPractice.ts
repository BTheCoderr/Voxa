import type { ChatCoachCorrection } from '../ai/providers/types';
import type { LanguageCode } from '../../constants/languages';
import type { ApiLearningPath } from '../realtime/learningPath';

/** A practice that was cut off, for example because the phone closed the app. Kept on this phone only. */
export type UnfinishedPractice = {
  userId: string;
  scenarioId: string;
  learningPath: ApiLearningPath;
  conversationId: string | null;
  situation: string;
  lessonId?: string;
  messages: { id: string; role: 'user' | 'assistant'; text: string; translation?: string; translationLanguage?: LanguageCode; romanized?: string }[];
  /** A line that never got its reply. It goes back into the text box. */
  unsent?: string;
  corrections: ChatCoachCorrection[];
  correctionCount: number;
  elapsedSeconds: number;
  savedAt: number;
};

export const UNFINISHED_KEY = '@voxa/practice/v1/unfinished';
export const unfinishedKey = (path: ApiLearningPath) => `${UNFINISHED_KEY}/${path}`;

const KEEP_MS = 24 * 60 * 60 * 1000;

/** Null when there is nothing this person can still pick up. */
export function readUnfinished(raw: string | null, userId: string, now = Date.now()): UnfinishedPractice | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as UnfinishedPractice;
    const age = now - saved.savedAt;
    const usable =
      saved.userId === userId &&
      age >= 0 &&
      age < KEEP_MS &&
      Array.isArray(saved.corrections) &&
      Array.isArray(saved.messages) &&
      (Boolean(saved.unsent) || saved.messages.some((message) => message.role === 'user'));
    return usable ? saved : null;
  } catch {
    return null;
  }
}
