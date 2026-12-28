import { router } from 'expo-router';
import { Alert, Platform } from 'react-native';

import type { LaunchLanguage, ScenarioId } from '@/constants/scenarios';
import type { AiPracticeMode } from '@/lib/ai/mode';
import {
  isLiveVoicePracticeReachable,
  isNativePracticeClient,
  LIVE_VOICE_SERVER_NOTE,
  LIVE_VOICE_UNAVAILABLE_ON_DEVICE,
} from '@/lib/ai/practiceAccess';
import { trackEvent } from '@/lib/analytics/track';
import { toApiLearningPath } from '@/lib/realtime/learningPath';

export type PracticeFocusOptions = {
  focus?: string;
  mission?: string;
};

type PracticeNavigation = 'push' | 'replace';

function navigateToPractice(
  pathname: '/(app)/text-practice/[scenarioId]' | '/(app)/conversation/[scenarioId]',
  params: {
    scenarioId: ScenarioId;
    path: string;
    focus?: string;
    mission?: string;
  },
  navigation: PracticeNavigation,
): void {
  if (navigation === 'replace') {
    router.replace({ pathname, params });
    return;
  }
  router.push({ pathname, params });
}

function sharedParams(
  scenarioId: ScenarioId,
  language: LaunchLanguage,
  options: PracticeFocusOptions,
) {
  const path = toApiLearningPath(language);
  return {
    scenarioId,
    path,
    ...(options.focus?.trim() ? { focus: options.focus.trim() } : {}),
    ...(options.mission?.trim() ? { mission: options.mission.trim() } : {}),
  };
}

/** Text coach (Groq/Gemini) with optional ElevenLabs playback per reply. */
export function openTextPractice(
  scenarioId: ScenarioId,
  language: LaunchLanguage,
  options: PracticeFocusOptions = {},
  navigation: PracticeNavigation = 'push',
): void {
  navigateToPractice(
    '/(app)/text-practice/[scenarioId]',
    sharedParams(scenarioId, language, options),
    navigation,
  );
}

/** Live OpenAI Realtime voice conversation (server quotas + opt-in flag). */
export function openVoicePractice(
  scenarioId: ScenarioId,
  language: LaunchLanguage,
  options: PracticeFocusOptions = {},
  navigation: PracticeNavigation = 'push',
): void {
  if (!isLiveVoicePracticeReachable()) {
    Alert.alert('Live voice unavailable', LIVE_VOICE_UNAVAILABLE_ON_DEVICE);
    return;
  }
  navigateToPractice(
    '/(app)/conversation/[scenarioId]',
    sharedParams(scenarioId, language, options),
    navigation,
  );
}

export function openScenarioPracticeByMode(
  mode: AiPracticeMode,
  scenarioId: ScenarioId,
  language: LaunchLanguage,
  options: PracticeFocusOptions = {},
  navigation: PracticeNavigation = 'push',
): void {
  if (mode === 'voice') {
    openVoicePractice(scenarioId, language, options, navigation);
    return;
  }
  openTextPractice(scenarioId, language, options, navigation);
}

function trackPracticeModeChoice(
  scenarioId: ScenarioId,
  language: LaunchLanguage,
  mode: AiPracticeMode,
  source: string,
): void {
  trackEvent('scenario_selected', {
    scenario_id: scenarioId,
    mode,
    learning_path: language,
    source,
  });
  trackEvent('practice_started', { scenario_id: scenarioId, mode, source });
  trackEvent('practice_mode_selected', { scenario_id: scenarioId, mode, source });
}

/**
 * Accessible choice between text and live voice. Does not change `EXPO_PUBLIC_AI_MODE`
 * (build default stays text for cost control).
 */
export function presentPracticeModeChoice(
  scenarioId: ScenarioId,
  language: LaunchLanguage,
  options: PracticeFocusOptions = {},
  source = 'practice_mode_choice',
  navigation: PracticeNavigation = 'push',
): void {
  if (Platform.OS === 'web') {
    trackPracticeModeChoice(scenarioId, language, 'text', source);
    openTextPractice(scenarioId, language, options, navigation);
    return;
  }

  if (!isNativePracticeClient()) {
    trackPracticeModeChoice(scenarioId, language, 'text', source);
    openTextPractice(scenarioId, language, options, navigation);
    return;
  }

  const voiceReachable = isLiveVoicePracticeReachable();
  const message = voiceReachable
    ? `Text uses the AI writing coach with gentle corrections. Live voice is real-time speech with separate daily limits. ${LIVE_VOICE_SERVER_NOTE}`
    : `Text practice is ready now. ${LIVE_VOICE_UNAVAILABLE_ON_DEVICE}`;

  Alert.alert('How do you want to practice?', message, [
    {
      text: 'Text practice',
      onPress: () => {
        trackPracticeModeChoice(scenarioId, language, 'text', source);
        openTextPractice(scenarioId, language, options, navigation);
      },
    },
    {
      text: voiceReachable ? 'Live voice practice' : 'Live voice (check availability)',
      onPress: () => {
        if (!voiceReachable) {
          Alert.alert('Live voice unavailable', LIVE_VOICE_UNAVAILABLE_ON_DEVICE);
          return;
        }
        trackPracticeModeChoice(scenarioId, language, 'voice', source);
        openVoicePractice(scenarioId, language, options, navigation);
      },
    },
    { text: 'Cancel', style: 'cancel' },
  ]);
}

/** Opens practice with an accessible mode chooser on native; text-only on web. */
export function openScenarioPractice(
  scenarioId: ScenarioId,
  language: LaunchLanguage,
  options: PracticeFocusOptions = {},
  source = 'scenario_open',
): void {
  presentPracticeModeChoice(scenarioId, language, options, source);
}