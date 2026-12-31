/** Keeps practices from repeating themselves. Free of React Native imports for tests. */

export type RecentPractice = {
  /** Per `scenario:path`: how often it was opened, when it was last finished, and the coach's last questions. */
  [scenarioAndPath: string]: { visits: number; finishedAt?: number; questions: string[] };
};

const KEEP_QUESTIONS = 5;
const MAX_SCENARIOS = 60;

/** The question that ends a reply, in any script the coach writes. */
export function lastQuestion(reply: string): string | null {
  return reply.match(/[^.!?。！？؟]*[?？؟](?=[^?？؟]*$)/)?.[0].replace(/^[\s¿"”’]+/, '').trim() || null;
}

export function readRecent(raw: string | null): RecentPractice {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as RecentPractice) : {};
  } catch {
    return {};
  }
}

export function noteVisit(recent: RecentPractice, key: string): RecentPractice {
  const entry = recent[key] ?? { visits: 0, questions: [] };
  const next = { ...recent, [key]: { ...entry, visits: entry.visits + 1 } };
  return Object.fromEntries(Object.entries(next).slice(-MAX_SCENARIOS));
}

export function noteFinished(
  recent: RecentPractice,
  key: string,
  replies: string[],
  now = Date.now(),
): RecentPractice {
  const entry = recent[key] ?? { visits: 1, questions: [] };
  const asked = replies.map(lastQuestion).filter((question): question is string => question !== null);
  const questions = [...new Set([...asked.reverse(), ...entry.questions])].slice(0, KEEP_QUESTIONS);
  return { ...recent, [key]: { ...entry, finishedAt: now, questions } };
}

/** The scenario practiced longest ago comes first, so suggestions rotate instead of repeating. */
export function rotateScenarios<S extends { id: string }>(scenarios: readonly S[], recent: RecentPractice, path: string): S[] {
  const last = (scenario: S) => recent[`${scenario.id}:${path}`]?.finishedAt ?? 0;
  return [...scenarios].sort((a, b) => last(a) - last(b));
}
