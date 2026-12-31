/**
 * Text that is looked up through a variable, such as `t(scenario.title)`. The tests use this list to
 * find anything without a French or Arabic translation. The app itself never loads it.
 */
import { COACH_MODES } from '../../constants/coachModes.ts';
import { PRACTICE_EVENTS } from '../../constants/events.ts';
import { COACHING_LANGUAGES, LANGUAGE_TRACKS } from '../../constants/languages.ts';
import { LESSON_TEXTS } from '../../constants/lessonPaths.ts';
import { CUSTOM_SCENARIO, SCENARIO_TOPICS, SCENARIOS } from '../../constants/scenarios.ts';
import { EXPERIENCE_LEVELS, PLAN_GOALS, SITUATIONS } from '../../constants/situations.ts';
import { LIMIT_MESSAGES } from '../../supabase/functions/ai-chat-coach/limits.ts';
import { PLUS_CHECK_FAILED_MESSAGE } from '../../supabase/functions/_shared/plus.ts';
import { AI_CONSENT_NEEDED_MESSAGE } from '../ai/consentMessage.ts';
import { STARTER_SOURCES } from '../practice/scenarioStarter.ts';
import { COACH_SKILL_LABELS } from '../progress/coachSkills.ts';
import { PLAN_TYPES } from '../purchases/plans.ts';
import { REMINDER_SCHEDULE } from '../reminders/plan.ts';

export const CONTENT_SOURCES: string[] = [
  ...new Set([
    ...[...SCENARIOS, CUSTOM_SCENARIO].flatMap((s) => [s.title, s.subtitle, s.focus, s.mission, s.difficulty]),
    ...SCENARIO_TOPICS.map(({ label }) => label),
    ...SITUATIONS.flatMap((s) => [
      s.label,
      s.example,
      s.opening.title,
      s.opening.mission,
      ...s.followUps.flatMap(({ options, question }) => [
        question,
        ...options.flatMap(({ label, step }) => [label, step.title, step.mission]),
      ]),
    ]),
    ...EXPERIENCE_LEVELS.map(({ label }) => label),
    ...PLAN_GOALS.flatMap(({ focus, label }) => [label, focus]),
    'Run through it once',
    'Play the whole conversation from start to end, the way it might really go.',
    'Play the whole conversation from start to end, with one harder question than usual.',
    ...PRACTICE_EVENTS.flatMap((e) => [
      e.name,
      e.long,
      e.recap,
      ...e.objectives,
      ...e.steps.flatMap(({ focus, mission, title }) => [title, focus, mission]),
    ]),
    ...COACH_MODES.flatMap(({ hint, label }) => [label, hint]),
    ...LANGUAGE_TRACKS.flatMap((track) => [
      track.label,
      track.hint,
      track.languageName,
      ...(track.romanization ? [track.romanization.label] : []),
      ...track.dialects.flatMap(({ hint, label }) => [label, hint]),
    ]),
    ...COACHING_LANGUAGES.map(({ label }) => label),
    ...STARTER_SOURCES,
    ...Object.values(COACH_SKILL_LABELS),
    ...Object.values(PLAN_TYPES).map(({ name }) => name),
    ...REMINDER_SCHEDULE.flatMap(({ body, title }) => [title, body]),
    ...Object.values(LIMIT_MESSAGES),
    ...LESSON_TEXTS,
    PLUS_CHECK_FAILED_MESSAGE,
    AI_CONSENT_NEEDED_MESSAGE,
  ]),
];
