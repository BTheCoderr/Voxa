/** Preparing for something real. Free of React Native imports for tests. */
import {
  getSituation,
  PLAN_GOALS,
  type Experience,
  type PlanGoal,
  type PracticeStep,
  type SituationId,
} from '../../constants/situations.ts';
import { t, tn } from '../i18n/core.ts';

export type PlanOutcome = 'well' | 'mixed' | 'hard';

export type PrepPlan = {
  situation: SituationId;
  /** In their own words. Goes to the coach only when a practice starts. */
  context: string;
  experience: Experience | null;
  goals: PlanGoal[];
  answers: Record<string, string>;
  /** The day it happens, as `YYYY-MM-DD`. */
  date: string | null;
  /** Practices finished in each language, by position in `planSteps`. */
  done: Record<string, number[]>;
  outcome?: PlanOutcome;
};

export const EMPTY_PLAN: Omit<PrepPlan, 'situation'> = {
  context: '',
  experience: null,
  goals: [],
  answers: {},
  date: null,
  done: {},
};

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

function readDone(saved: unknown): PrepPlan['done'] {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
  return Object.fromEntries(
    Object.entries(saved).flatMap(([path, done]) => (Array.isArray(done) ? [[path, done.filter(Number.isInteger)]] : [])),
  );
}

export const stepsDone = (plan: PrepPlan, path: string): number[] => plan.done[path] ?? [];

export function readPlan(raw: string | null): PrepPlan | null {
  try {
    const saved = raw ? (JSON.parse(raw) as Partial<PrepPlan> | null) : null;
    if (!saved || !getSituation(saved.situation)) return null;
    return {
      ...EMPTY_PLAN,
      ...saved,
      situation: saved.situation!,
      goals: Array.isArray(saved.goals) ? saved.goals : [],
      answers: saved.answers && typeof saved.answers === 'object' ? saved.answers : {},
      date: typeof saved.date === 'string' && DAY_KEY.test(saved.date) ? saved.date : null,
      done: readDone(saved.done),
    };
  } catch {
    return null;
  }
}

/** Three or four practices: how to begin, what they said is hard, and one run from start to end. */
export function planSteps(plan: PrepPlan): (PracticeStep & { focus?: string })[] {
  const situation = getSituation(plan.situation)!;
  const chosen = situation.followUps.flatMap(({ id, options }) => {
    const answer = options.find((option) => option.id === plan.answers[id]);
    return answer ? [answer.step] : [];
  });
  const middle = chosen.length > 0 ? chosen : [situation.followUps[0]!.options[0]!.step];
  const steps: PracticeStep[] = [
    plan.experience === 'first'
      ? { ...situation.opening, mission: `${situation.opening.mission} Take it slowly, this is your first time.` }
      : situation.opening,
    ...middle,
    {
      title: 'Run through it once',
      mission:
        plan.experience === 'often'
          ? 'Play the whole conversation from start to end, with one harder question than usual.'
          : 'Play the whole conversation from start to end, the way it might really go.',
    },
  ];
  const focuses = plan.goals.flatMap((goal) => PLAN_GOALS.find(({ id }) => id === goal)?.focus ?? []);
  return steps.map((step, index) => ({ ...step, focus: focuses[index % (focuses.length || 1)] }));
}

export function nextStep(plan: PrepPlan, path: string): number | null {
  const done = stepsDone(plan, path);
  const next = planSteps(plan).findIndex((_, index) => !done.includes(index));
  return next === -1 ? null : next;
}

const asUtc = (day: string) => Date.parse(`${day}T00:00:00Z`);

export function daysUntil(date: string, today: string): number {
  return Math.round((asUtc(date) - asUtc(today)) / 86_400_000);
}

export function addDays(day: string, days: number): string {
  return new Date(asUtc(day) + days * 86_400_000).toISOString().slice(0, 10);
}

export function whenLabel(date: string, today: string): string {
  const days = daysUntil(date, today);
  if (days < 0) return t('It has passed');
  if (days === 0) return t('Today');
  if (days === 1) return t('Tomorrow');
  return tn(days, 'In {count} day', 'In {count} days');
}
