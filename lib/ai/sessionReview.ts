import type { Scenario } from '@/constants/scenarios';
import type { ChatCoachCorrection, SessionCoachReview } from '@/lib/ai/providers/types';
import type { CoachSkillTag } from '@/lib/progress/coachSkills';
import { t } from '../i18n/core.ts';

const DEFAULT_FOCUS_BY_SCENARIO: Record<Scenario['id'], CoachSkillTag> = {
  job_interview: 'conciseness',
  business_meeting: 'professional_tone',
  networking: 'conversation_flow',
  small_talk: 'natural_phrasing',
  airport: 'response_building',
  restaurant: 'politeness',
  customer_support: 'clarity',
  travel: 'vocabulary',
  dating: 'conversation_flow',
  difficult_conversation: 'clarity',
  custom: 'response_building',
};

export function fallbackSessionReview(
  scenario: Scenario,
  corrections: ChatCoachCorrection[] = [],
): SessionCoachReview {
  const firstCorrection = corrections.find((item) => item.improved || item.explanation);
  const focusTag = DEFAULT_FOCUS_BY_SCENARIO[scenario.id];

  return {
    headline: t('Finished: {scenario}', { scenario: t(scenario.title) }),
    strength: t('You stayed in the conversation and practiced instead of only studying.'),
    strengthTag: 'conversation_flow',
    focus:
      firstCorrection?.explanation ||
      firstCorrection?.improved ||
      t('Keep working on this with another short practice: {focus}.', { focus: t(scenario.focus) }),
    focusTag,
    nextMission: t(scenario.mission),
    suggestedScenarioId: scenario.id,
  };
}

export function sessionSummaryFromReview(review: SessionCoachReview): string {
  return t('{headline}. Next focus: {focus}', { headline: review.headline, focus: review.focus });
}
