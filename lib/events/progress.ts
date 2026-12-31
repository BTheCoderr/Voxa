/** Which steps of an event are done, per event. Free of React Native imports for tests. */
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

export function finishEventStep(progress: EventProgress, slug: string, step: number): EventProgress {
  return { ...progress, [slug]: [...new Set([...(progress[slug] ?? []), step])] };
}
