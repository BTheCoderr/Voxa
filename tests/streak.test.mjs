import assert from 'node:assert/strict';
import test from 'node:test';

import { currentStreak, localDayKey, nextStreak } from '../lib/progress/streak.ts';

test('practicing on consecutive local evenings builds the streak', () => {
  // 8 PM on the 5th and 6th; in UTC-5 those are already the 6th and 7th in UTC.
  assert.equal(localDayKey(new Date(2026, 0, 5, 20)), '2026-01-05');
  assert.equal(nextStreak(3, '2026-01-05', '2026-01-06'), 4);
});

test('same day keeps the streak, one missed day is forgiven, two restart it', () => {
  assert.equal(nextStreak(3, '2026-01-06', '2026-01-06'), 3);
  assert.equal(nextStreak(3, '2026-01-04', '2026-01-06'), 4);
  assert.equal(nextStreak(3, '2026-01-03', '2026-01-06'), 1);
  assert.equal(nextStreak(0, null, '2026-01-06'), 1);
});

test('a last day ahead of today does not cost the streak', () => {
  assert.equal(nextStreak(3, '2026-01-07', '2026-01-06'), 3);
});

test('a streak shows until two whole days are missed', () => {
  assert.equal(currentStreak(3, '2026-01-05', '2026-01-06'), 3);
  assert.equal(currentStreak(3, '2026-01-04', '2026-01-06'), 3);
  assert.equal(currentStreak(3, '2026-01-03', '2026-01-06'), 0);
  assert.equal(currentStreak(0, null, '2026-01-06'), 0);
});
