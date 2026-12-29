import assert from 'node:assert/strict';
import { test } from 'node:test';

import { classifyEngagement } from '../lib/retention/classify.ts';
import { daysSinceDayKey, localDayKey } from '../lib/retention/time.ts';

test('local day keys respect timezone boundaries', () => {
  const lateUtc = new Date('2026-12-28T03:30:00Z');
  const key = localDayKey(lateUtc);
  assert.match(key, /^\d{4}-\d{2}-\d{2}$/);
  const inactive = daysSinceDayKey('2026-12-25', lateUtc);
  assert.ok(inactive !== null && inactive >= 2);
});

test('inactivity flips returning to active after practice today', () => {
  const today = localDayKey(new Date('2026-12-27T18:00:00'));
  assert.equal(
    classifyEngagement({
      completedSessionCount: 6,
      streak: 2,
      lastCompletedPracticeDay: today,
      completedEndedAtIso: [`${today}T12:00:00`],
      now: new Date('2026-12-27T20:00:00'),
    }),
    'active',
  );
});