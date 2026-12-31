import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import type { ScenarioId } from '@/constants/scenarios';

type IconName = ComponentProps<typeof Ionicons>['name'];

const SCENARIO_ICONS: Record<ScenarioId, IconName> = {
  job_interview: 'briefcase-outline',
  business_meeting: 'people-outline',
  networking: 'share-social-outline',
  small_talk: 'chatbubble-ellipses-outline',
  airport: 'airplane-outline',
  restaurant: 'restaurant-outline',
  customer_support: 'headset-outline',
  travel: 'map-outline',
  dating: 'heart-outline',
  difficult_conversation: 'shield-half-outline',
  custom: 'create-outline',
};

/** Saved sessions store the scenario as free text, so unknown ids get a neutral icon. */
export function scenarioIcon(id: string): IconName {
  return SCENARIO_ICONS[id as ScenarioId] ?? 'chatbubble-outline';
}
