/** Which steps of an event are done, per event and language (`airport-english:spanish`). Free of React Native imports for tests. */
export type EventProgress = Record<string, number[]>;

export function readEventProgress(raw: string | null): EventProgress {
  try {
    const saved: unknown = raw ? JSON.parse(raw) : {};
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
    return Object.fromEntries(
      Object.entries(saved).filter(([, done]) => Array.isArray(done) && done.every(Number.isInteger)),
    ) as EventProgress;
  } catch {
    return {};
  }
}

const keyFor = (slug: string, path: string) => `${slug}:${path}`;

export function eventStepsDone(progress: EventProgress, slug: string, path: string): number[] {
  return progress[keyFor(slug, path)] ?? [];
}

export function finishEventStep(progress: EventProgress, slug: string, path: string, step: number): EventProgress {
  return { ...progress, [keyFor(slug, path)]: [...new Set([...eventStepsDone(progress, slug, path), step])] };
}
