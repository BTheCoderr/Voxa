import type { Scenario, ScenarioId } from '@/constants/scenarios';
import { getScenario } from '@/constants/scenarios';
import type { ComebackNudge } from '@/lib/practice/comeback';
import { buildComebackNudge } from '@/lib/practice/comeback';
import type { PersonalizedMission } from '@/lib/practice/coachPlan';
import { getDailyMission } from '@/lib/practice/dailyMission';
import type { BehaviorProfile } from '@/lib/retention/behavior';
import { completionRateLabel, pickScenarioFromBehavior } from '@/lib/retention/behavior';
import {
  type EngagementState,
  classifyEngagement,
  engagementEncouragement,
  type EngagementSignals,
} from '@/lib/retention/engagement';
import type { UnfinishedPractice } from '@/lib/retention/storage';
import type { WeeklyCoachPlan } from '@/lib/progress/weeklyCoachPlan';
import type { LaunchLanguage } from '@/constants/scenarios';

export type DailyRecommendationSource =
  | 'unfinished_plan'
  | 'coach_recommendation'
  | 'behavior_affinity'
  | 'daily_mission'
  | 'comeback_challenge';

export type AdaptiveDailyRecommendation = {
  scenarioId: ScenarioId;
  title: string;
  durationMin: number;
  source: DailyRecommendationSource;
  focus?: string;
  mission?: string;
};

export type AdaptiveHomeContent = {
  engagement: EngagementState;
  encouragement: string;
  completionHint: string | null;
  recommendation: AdaptiveDailyRecommendation | null;
  comebackNudge: ComebackNudge | null;
  unfinished: UnfinishedPractice | null;
};

export function buildAdaptiveHomeContent(args: {
  engagementSignals: EngagementSignals;
  engagementOverride?: EngagementState | null;
  behavior: BehaviorProfile;
  scenarios: Scenario[];
  language: LaunchLanguage;
  weeklyPlan: WeeklyCoachPlan | null;
  personalizedMission: PersonalizedMission | null;
  unfinished: UnfinishedPractice | null;
  streak: number;
  lastActivityDay?: string | null;
  fallbackScenarioId?: ScenarioId | null;
  now?: Date;
}): AdaptiveHomeContent {
  const now = args.now ?? new Date();
  const engagement =
    args.engagementOverride ?? classifyEngagement(args.engagementSignals);
  const encouragement = engagementEncouragement(engagement);
  const completionHint = completionRateLabel(args.behavior.sessionCompletionRate);

  const filtered = args.scenarios;
  const daily = getDailyMission(filtered, now);
  const planItem = args.weeklyPlan?.items.find((item) => !item.completed) ?? null;

  let recommendation: AdaptiveDailyRecommendation | null = null;

  if (planItem) {
    const scenario = getScenario(planItem.scenarioId);
    recommendation = {
      scenarioId: planItem.scenarioId,
      title: scenario?.title ?? planItem.scenarioTitle,
      durationMin: scenario?.durationMin ?? 8,
      source: 'unfinished_plan',
      focus: planItem.focus,
      mission: planItem.mission,
    };
  }

  if (!recommendation && args.personalizedMission) {
    const scenario = getScenario(args.personalizedMission.scenarioId as ScenarioId);
    if (scenario && scenario.languages.includes(args.language)) {
      recommendation = {
        scenarioId: scenario.id,
        title: scenario.title,
        durationMin: scenario.durationMin,
        source: 'coach_recommendation',
        focus: args.personalizedMission.focus,
        mission: args.personalizedMission.instruction,
      };
    }
  }

  if (!recommendation) {
    const affinityId = pickScenarioFromBehavior(
      args.behavior.topScenarios,
      args.fallbackScenarioId ?? daily?.id ?? null,
    );
    if (affinityId) {
      const scenario = getScenario(affinityId);
      if (scenario) {
        recommendation = {
          scenarioId: scenario.id,
          title: scenario.title,
          durationMin: scenario.durationMin,
          source:
            args.behavior.topScenarios[0]?.scenarioId === affinityId
              ? 'behavior_affinity'
              : 'daily_mission',
        };
      }
    }
  }

  if (!recommendation && daily) {
    recommendation = {
      scenarioId: daily.id,
      title: daily.title,
      durationMin: daily.durationMin,
      source: 'daily_mission',
    };
  }

  const comebackNudge = buildComebackNudge({
    weeklyPlan: args.weeklyPlan,
    streak: args.streak,
    lastActivityDay: args.lastActivityDay,
    now,
    fallbackScenarioId: recommendation?.scenarioId ?? args.fallbackScenarioId ?? null,
  });

  if (
    comebackNudge &&
    (engagement === 'returning' || engagement === 'at_risk' || engagement === 'dormant')
  ) {
    recommendation = {
      scenarioId: comebackNudge.scenarioId,
      title: getScenario(comebackNudge.scenarioId)?.title ?? comebackNudge.scenarioId,
      durationMin: getScenario(comebackNudge.scenarioId)?.durationMin ?? 8,
      source: 'comeback_challenge',
      focus: comebackNudge.focus,
      mission: comebackNudge.mission,
    };
  }

  return {
    engagement,
    encouragement,
    completionHint,
    recommendation,
    comebackNudge,
    unfinished: args.unfinished,
  };
}