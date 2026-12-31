import { router } from 'expo-router';

import type { LaunchLanguage, ScenarioId } from '@/constants/scenarios';
import { isTextPracticeMode } from '@/lib/ai/mode';
import type { StepRef } from '@/lib/practice/steps';
import { toApiLearningPath } from '@/lib/realtime/learningPath';

export type PracticeFocusOptions = {
  focus?: string;
  mission?: string;
  /** Completes this guided lesson when the text session is finished. */
  lessonId?: string;
  /** Fills in "What are you preparing for?" on the practice screen. */
  situation?: string;
  /** Marks a step of a preparation or an event as done when the session is finished. */
  step?: StepRef;
};

/** Opens text or voice practice based on EXPO_PUBLIC_AI_MODE. */
export function openScenarioPractice(
  scenarioId: ScenarioId,
  language: LaunchLanguage,
  options: PracticeFocusOptions = {},
): void {
  const path = toApiLearningPath(language);
  const sharedParams = {
    scenarioId,
    path,
    ...(options.focus?.trim() ? { focus: options.focus.trim() } : {}),
    ...(options.mission?.trim() ? { mission: options.mission.trim() } : {}),
  };

  if (isTextPracticeMode()) {
    router.push({
      pathname: '/(app)/text-practice/[scenarioId]',
      params: {
        ...sharedParams,
        ...(options.lessonId ? { lessonId: options.lessonId } : {}),
        ...(options.situation ? { situation: options.situation } : {}),
        ...(options.step ? { step: options.step } : {}),
      },
    });
    return;
  }

  router.push({
    pathname: '/(app)/conversation/[scenarioId]',
    params: sharedParams,
  });
}

/** Voice (OpenAI Realtime) — premium / experimental. */
export function openVoicePractice(scenarioId: ScenarioId, language: LaunchLanguage): void {
  router.push({
    pathname: '/(app)/conversation/[scenarioId]',
    params: { scenarioId, path: toApiLearningPath(language) },
  });
}
