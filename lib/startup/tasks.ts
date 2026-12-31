/** Starting the app without depending on optional services. Free of React Native imports for tests. */

/** Resolves with the fallback when `work` fails or takes too long. */
export function withFallback<T>(work: Promise<T>, fallback: T, timeoutMs: number, onFallback?: () => void): Promise<T> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: T, usedFallback: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (usedFallback) onFallback?.();
      resolve(value);
    };
    const timer = setTimeout(() => finish(fallback, true), timeoutMs);
    work.then(
      (value) => finish(value, false),
      () => finish(fallback, true),
    );
  });
}

export type StartupTask = { name: string; run: () => unknown };

/** Runs each task by itself, so a broken one can't stop the others or the app. */
export function runStartupTasks(tasks: StartupTask[], onFailure: (name: string, error: unknown) => void): void {
  for (const { name, run } of tasks) {
    try {
      const result = run();
      if (result instanceof Promise) result.catch((error: unknown) => onFailure(name, error));
    } catch (error) {
      onFailure(name, error);
    }
  }
}

const DAY = 24 * 60 * 60 * 1000;
const RETENTION_DAYS = [1, 7, 30];

/** 1, 7 or 30 when today is that many days after the first visit, otherwise null. */
export function retentionDay(firstDay: string, today: string): number | null {
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${firstDay}T00:00:00Z`)) / DAY);
  return RETENTION_DAYS.includes(days) ? days : null;
}
