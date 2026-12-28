import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  dedupeReminderIdentifiers,
  isWithinQuietHours,
  reminderNotificationId,
  resolveReminderFireHour,
  shouldScheduleReminderToday,
} from '../lib/retention/reminderMessages.ts';

test('dedupes notification identifiers', () => {
  assert.deepEqual(
    dedupeReminderIdentifiers([
      'voxa-practice-reminder-2026-12-27',
      'voxa-practice-reminder-2026-12-27',
      '',
      'voxa-practice-reminder-2026-12-28',
    ]),
    ['voxa-practice-reminder-2026-12-27', 'voxa-practice-reminder-2026-12-28'],
  );
});

test('notification id is stable per day key', () => {
  assert.equal(reminderNotificationId('2026-12-27'), 'voxa-practice-reminder-2026-12-27');
});

test('quiet hours wrap overnight', () => {
  assert.equal(isWithinQuietHours(23, 22, 8), true);
  assert.equal(isWithinQuietHours(7, 22, 8), true);
  assert.equal(isWithinQuietHours(12, 22, 8), false);
});

test('skips duplicate sends on the same day', () => {
  assert.equal(
    shouldScheduleReminderToday({
      todayKey: '2026-12-27',
      lastSentDayKey: '2026-12-27',
      consecutiveIgnores: 0,
    }),
    false,
  );
});

test('throttles after repeated ignores', () => {
  assert.equal(
    shouldScheduleReminderToday({
      todayKey: '2026-12-29',
      lastSentDayKey: '2026-12-28',
      consecutiveIgnores: 4,
    }),
    false,
  );
});

test('resolve reminder hour outside quiet window', () => {
  assert.equal(resolveReminderFireHour(18, 22, 8), 18);
});