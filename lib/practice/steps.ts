import { getPracticeEvent } from '@/constants/events';
import { trackEvent } from '@/lib/analytics/track';
import { eventStepsDone, finishEventStep } from '@/lib/events/progress';
import { eventProgressStore } from '@/lib/events/useEventProgress';
import { stepsDone } from '@/lib/prepare/plan';
import { planStore } from '@/lib/prepare/usePrepPlan';
import type { ApiLearningPath } from '@/lib/realtime/learningPath';

/** A practice that belongs to something bigger: `prepare:1`, or `event:airport-english:0`. */
export type StepRef = string;

export const planStepRef = (index: number): StepRef => `prepare:${index}`;
export const eventStepRef = (slug: string, index: number): StepRef => `event:${slug}:${index}`;

/** Marks the step as done, in the language it was practiced in. */
export async function recordStep(ref: StepRef, path: ApiLearningPath): Promise<void> {
  const [kind, ...rest] = ref.split(':');
  const index = Number(rest.at(-1));
  if (!Number.isInteger(index)) return;
  if (kind === 'prepare') {
    await planStore.update(
      (plan) => plan && { ...plan, done: { ...plan.done, [path]: [...new Set([...stepsDone(plan, path), index])] } },
    );
    trackEvent('preparation_step_completed', { step: index });
    return;
  }
  const event = kind === 'event' ? getPracticeEvent(rest[0]) : undefined;
  if (!event || !event.steps[index]) return;
  await eventProgressStore.update((progress) => finishEventStep(progress, event.slug, path, index));
  const done = eventStepsDone(eventProgressStore.current(), event.slug, path).length;
  trackEvent('event_step_completed', { event: event.slug, step: index, done, completed: done === event.steps.length });
}
