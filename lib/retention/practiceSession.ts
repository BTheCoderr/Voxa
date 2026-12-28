import type { LaunchLanguage } from '@/constants/scenarios';
import {
  clearUnfinishedPractice,
  saveUnfinishedPractice,
  type UnfinishedPractice,
} from '@/lib/retention/storage';
import { recordMeaningfulInteractionStarted, trackSessionAbandonment } from '@/lib/retention/analytics';
import { getAppLaunchElapsedMs } from '@/lib/retention/bootstrap';

export async function markPracticeStarted(args: {
  scenarioId: string;
  scenarioTitle: string;
  conversationId?: string | null;
  mode: 'voice' | 'text';
  learningPath?: LaunchLanguage;
}): Promise<void> {
  const payload: UnfinishedPractice = {
    scenarioId: args.scenarioId,
    scenarioTitle: args.scenarioTitle,
    conversationId: args.conversationId ?? null,
    mode: args.mode,
    startedAt: new Date().toISOString(),
    learningPath: args.learningPath,
  };
  await saveUnfinishedPractice(payload);
  void recordMeaningfulInteractionStarted(getAppLaunchElapsedMs());
}

export async function markPracticeCompletedLocal(): Promise<void> {
  await clearUnfinishedPractice();
}

export function reportPracticeAbandoned(args: {
  scenarioId: string;
  mode: 'voice' | 'text';
  hadTranscript: boolean;
}): void {
  trackSessionAbandonment(args);
}