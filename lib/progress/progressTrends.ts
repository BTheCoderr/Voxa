import type { CoachSkillTag } from '@/lib/progress/coachSkills';
import { coachSkillLabel } from '@/lib/progress/coachSkills';
import { parseStoredCoachReview } from '@/lib/progress/coachMemory';
import type { ProgressTrendConversation, ProgressTrendData } from '@/lib/db/conversations';
import type { UserLevel } from '@/lib/realtime/types';
import { practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import { t, tn } from '../i18n/core.ts';

export type ProgressTrendItemKind =
  | 'focus_less'
  | 'focus_more'
  | 'strength_more'
  | 'corrections'
  | 'range'
  | 'difficulty';

export type ProgressTrendItem = {
  id: string;
  kind: ProgressTrendItemKind;
  eyebrow: string;
  title: string;
  detail: string;
  recentLabel: string;
  earlierLabel: string;
};

export type ProgressTrendSummary = {
  ready: boolean;
  sessionsAvailable: number;
  windowSize: number;
  recentReviewedCount: number;
  earlierReviewedCount: number;
  headline: string;
  summary: string;
  items: ProgressTrendItem[];
};

function countIds(ids: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const id of ids) map.set(id, (map.get(id) ?? 0) + 1);
  return map;
}

function countSkillTags(tags: CoachSkillTag[]): Map<CoachSkillTag, number> {
  const map = new Map<CoachSkillTag, number>();
  for (const tag of tags) map.set(tag, (map.get(tag) ?? 0) + 1);
  return map;
}

function largestSkillChange(
  earlier: Map<CoachSkillTag, number>,
  recent: Map<CoachSkillTag, number>,
  direction: 'down' | 'up',
): { tag: CoachSkillTag; earlier: number; recent: number } | null {
  const tags = new Set<CoachSkillTag>([...earlier.keys(), ...recent.keys()]);
  let best: { tag: CoachSkillTag; earlier: number; recent: number; delta: number } | null = null;

  for (const tag of tags) {
    const earlierCount = earlier.get(tag) ?? 0;
    const recentCount = recent.get(tag) ?? 0;
    const delta = direction === 'down' ? earlierCount - recentCount : recentCount - earlierCount;
    if (delta <= 0) continue;
    if (!best || delta > best.delta) {
      best = { tag, earlier: earlierCount, recent: recentCount, delta };
    }
  }

  return best ? { tag: best.tag, earlier: best.earlier, recent: best.recent } : null;
}

function dominantLevel(rows: ProgressTrendConversation[]): { level: UserLevel; count: number } | null {
  const counts = new Map<UserLevel, number>();
  for (const row of rows) {
    const level = row.user_level as UserLevel;
    if (level !== 'beginner' && level !== 'intermediate' && level !== 'advanced') continue;
    counts.set(level, (counts.get(level) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([level, count]) => ({ level, count }))[0] ?? null;
}

function levelDistribution(rows: ProgressTrendConversation[]): string {
  const order: UserLevel[] = ['beginner', 'intermediate', 'advanced'];
  const counts = new Map<UserLevel, number>();
  for (const row of rows) {
    const level = row.user_level as UserLevel;
    if (!order.includes(level)) continue;
    counts.set(level, (counts.get(level) ?? 0) + 1);
  }

  const parts = order
    .map((level) => ({ level, count: counts.get(level) ?? 0 }))
    .filter((item) => item.count > 0)
    .map((item) => `${item.count} ${practiceLevelLabel(item.level)}`);

  return parts.join(' · ') || t('No level data');
}

export function buildProgressTrends(data: ProgressTrendData): ProgressTrendSummary {
  const sessionsAvailable = data.conversations.length;
  const windowSize = Math.min(4, Math.floor(sessionsAvailable / 2));

  if (windowSize < 3) {
    return {
      ready: false,
      sessionsAvailable,
      windowSize,
      recentReviewedCount: 0,
      earlierReviewedCount: 0,
      headline: t('Your trend line is still forming'),
      summary:
        t('Finish at least six completed sessions in this learning path. Voxa compares equally sized recent and earlier windows so the comparison stays fair.'),
      items: [],
    };
  }

  const recent = data.conversations.slice(0, windowSize);
  const earlier = data.conversations.slice(windowSize, windowSize * 2);
  const userTurns = countIds(data.userMessageConversationIds);
  const corrections = countIds(data.correctionConversationIds);
  const items: ProgressTrendItem[] = [];

  const recentReviews = recent
    .map((row) => parseStoredCoachReview(row.coach_review))
    .filter((review): review is NonNullable<ReturnType<typeof parseStoredCoachReview>> => Boolean(review));
  const earlierReviews = earlier
    .map((row) => parseStoredCoachReview(row.coach_review))
    .filter((review): review is NonNullable<ReturnType<typeof parseStoredCoachReview>> => Boolean(review));

  if (recentReviews.length >= 2 && earlierReviews.length >= 2) {
    const recentLabel = (count: number) => t('{count} of {total} recent', { count, total: recentReviews.length });
    const earlierLabel = (count: number) => t('{count} of {total} earlier', { count, total: earlierReviews.length });
    const focusDetail = (skill: string, change: { earlier: number; recent: number }) =>
      t(
        '{skill} was the main coaching focus in {earlier} of {earlierTotal} earlier reviewed sessions and {recent} of {recentTotal} recent reviewed sessions.',
        { skill, ...change, earlierTotal: earlierReviews.length, recentTotal: recentReviews.length },
      );
    const recentFocus = countSkillTags(recentReviews.map((review) => review.focusTag));
    const earlierFocus = countSkillTags(earlierReviews.map((review) => review.focusTag));
    const focusLess = largestSkillChange(earlierFocus, recentFocus, 'down');
    const focusMore = largestSkillChange(earlierFocus, recentFocus, 'up');

    if (focusLess) {
      const label = coachSkillLabel(focusLess.tag);
      items.push({
        id: `focus-less:${focusLess.tag}`,
        kind: 'focus_less',
        eyebrow: t('Less often a coaching focus'),
        title: t('{skill} is showing up less often', { skill: label }),
        detail: focusDetail(label, focusLess),
        recentLabel: recentLabel(focusLess.recent),
        earlierLabel: earlierLabel(focusLess.earlier),
      });
    } else if (focusMore) {
      const label = coachSkillLabel(focusMore.tag);
      items.push({
        id: `focus-more:${focusMore.tag}`,
        kind: 'focus_more',
        eyebrow: t('Showing up more as a focus'),
        title: t('{skill} needs more attention recently', { skill: label }),
        detail: focusDetail(label, focusMore),
        recentLabel: recentLabel(focusMore.recent),
        earlierLabel: earlierLabel(focusMore.earlier),
      });
    }

    const recentStrength = countSkillTags(recentReviews.map((review) => review.strengthTag));
    const earlierStrength = countSkillTags(earlierReviews.map((review) => review.strengthTag));
    const strengthMore = largestSkillChange(earlierStrength, recentStrength, 'up');

    if (strengthMore) {
      const label = coachSkillLabel(strengthMore.tag);
      items.push({
        id: `strength-more:${strengthMore.tag}`,
        kind: 'strength_more',
        eyebrow: t('Emerging strength'),
        title: t('{skill} is appearing more as a strength', { skill: label }),
        detail: t(
          '{skill} was tagged as a strength in {earlier} of {earlierTotal} earlier reviewed sessions and {recent} of {recentTotal} recent reviewed sessions.',
          { skill: label, ...strengthMore, earlierTotal: earlierReviews.length, recentTotal: recentReviews.length },
        ),
        recentLabel: recentLabel(strengthMore.recent),
        earlierLabel: earlierLabel(strengthMore.earlier),
      });
    }
  }

  const recentTurns = recent.reduce((sum, row) => sum + (userTurns.get(row.id) ?? 0), 0);
  const earlierTurns = earlier.reduce((sum, row) => sum + (userTurns.get(row.id) ?? 0), 0);
  const recentCorrections = recent.reduce((sum, row) => sum + (corrections.get(row.id) ?? 0), 0);
  const earlierCorrections = earlier.reduce((sum, row) => sum + (corrections.get(row.id) ?? 0), 0);

  if (recentTurns >= 4 && earlierTurns >= 4) {
    const recentRate = recentCorrections / recentTurns;
    const earlierRate = earlierCorrections / earlierTurns;
    const delta = recentRate - earlierRate;
    const title =
      Math.abs(delta) < 0.08
        ? t('Saved correction frequency is fairly steady')
        : delta < 0
          ? t('Fewer corrections are being saved per learner turn')
          : t('More corrections are being saved per learner turn');

    items.push({
      id: 'correction-frequency',
      kind: 'corrections',
      eyebrow: t('Correction activity'),
      title,
      detail: t(
        'Saved corrections per learner turn. Recent: {recent} in {recentTurns}. Earlier: {earlier} in {earlierTurns}. This is coaching activity, not a proficiency score.',
        { recent: recentCorrections, recentTurns, earlier: earlierCorrections, earlierTurns },
      ),
      recentLabel: t('{count} / {turns} turns', { count: recentCorrections, turns: recentTurns }),
      earlierLabel: t('{count} / {turns} turns', { count: earlierCorrections, turns: earlierTurns }),
    });
  }

  const recentRange = new Set(recent.map((row) => row.scenario_id)).size;
  const earlierRange = new Set(earlier.map((row) => row.scenario_id)).size;
  const rangeTitle =
    recentRange > earlierRange
      ? t('You are practicing across more situations')
      : recentRange < earlierRange
        ? t('Recent practice is more concentrated')
        : t('Your scenario range is steady');

  items.push({
    id: 'scenario-range',
    kind: 'range',
    eyebrow: t('Practice range'),
    title: rangeTitle,
    detail: t('Different scenarios in your {size} recent sessions: {recent}. In the {size} before them: {earlier}.', {
      size: windowSize,
      recent: recentRange,
      earlier: earlierRange,
    }),
    recentLabel: tn(recentRange, '{count} scenario', '{count} scenarios'),
    earlierLabel: tn(earlierRange, '{count} scenario', '{count} scenarios'),
  });

  const recentLevel = dominantLevel(recent);
  const earlierLevel = dominantLevel(earlier);
  if (recentLevel || earlierLevel) {
    const changed = recentLevel?.level !== earlierLevel?.level;
    items.push({
      id: 'difficulty-context',
      kind: 'difficulty',
      eyebrow: t('Difficulty context'),
      title: changed ? t('Your practiced difficulty changed') : t('Your practiced difficulty is consistent'),
      detail:
        t('This context matters when reading other trends: harder sessions can naturally create more coaching corrections without meaning your skill went backward.'),
      recentLabel: levelDistribution(recent),
      earlierLabel: levelDistribution(earlier),
    });
  }

  const hasSkillComparison = recentReviews.length >= 2 && earlierReviews.length >= 2;
  const headline = hasSkillComparison
    ? t('Your recent practice has a pattern')
    : t('Your behavior trends are visible now');
  const summary = hasSkillComparison
    ? t('Comparing your latest {size} completed sessions with the {size} before them on this learning path.', { size: windowSize })
    : t('Voxa can compare range, correction activity, and difficulty now. Strength/focus trends will unlock after at least two saved Coach Recaps exist in each comparison window.');

  return {
    ready: true,
    sessionsAvailable,
    windowSize,
    recentReviewedCount: recentReviews.length,
    earlierReviewedCount: earlierReviews.length,
    headline,
    summary,
    items,
  };
}