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
};
