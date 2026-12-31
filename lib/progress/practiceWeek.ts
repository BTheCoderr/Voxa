/** Leaving a session open should not count as hours of practice. */
const MAX_SESSION_MINUTES = 30;

export type PracticeDay = { date: Date; practiced: boolean; isToday: boolean };

export type PracticeWeek = {
  sessions: number;
  minutes: number;
  days: PracticeDay[];
};

type CompletedSession = { started_at: string; ended_at: string | null };

function sameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}

export function buildPracticeWeek(
  sessions: CompletedSession[],
  weekStart: Date,
  now = new Date(),
): PracticeWeek {
  const finished = sessions.flatMap((session) =>
    session.ended_at
      ? [{ start: new Date(session.started_at), end: new Date(session.ended_at) }]
      : [],
  );

  const minutes = finished.reduce((total, { start, end }) => {
    const length = (end.getTime() - start.getTime()) / 60_000;
    return total + Math.min(Math.max(length, 0), MAX_SESSION_MINUTES);
  }, 0);

  const days = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + offset);
    return {
      date,
      practiced: finished.some(({ end }) => sameLocalDay(end, date)),
      isToday: sameLocalDay(date, now),
    };
  });

  return { sessions: finished.length, minutes: Math.round(minutes), days };
}
