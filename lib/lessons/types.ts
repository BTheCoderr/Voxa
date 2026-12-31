import type { ScenarioId } from '@/constants/scenarios';

export type LessonMode = 'lecture' | 'practice';

export type LessonNode = {
  id: string;
  title: string;
  subtitle: string;
  order: number;
  /** Maps to the existing scenario engine for practice. */
  scenarioId: ScenarioId;
  lecture: {
    id: string;
    text: string;
  }[];
  /** Lines to hear, save and say aloud. Older lessons keep theirs inside the notes. */
  phrases?: {
    text: string;
    /** In English. Other languages come from the lesson catalogs. */
    means: string;
    /** How it is said, in Latin letters. */
    roman?: string;
  }[];
};
