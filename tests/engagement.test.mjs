import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  classifyEngagement,
  engagementEncouragement,
} from '../lib/retention/classify.ts';

const NOW = new Date('2026-12-27T15:00:00');

test('classifies brand-new learners', () => {
  assert.equal(
    classifyEngagement({
      completedSessionCount: 0,
      streak: 0,
      firstAppOpenDay: '2026-12-25',
      now: NOW,
    }),
    'new',
  );
});

test('classifies dormant after long inactivity', () => {
  assert.equal(
    classifyEngagement({
      completedSessionCount: 5,
      streak: 0,
      lastCompletedPracticeDay: '2026-12-01',
      now: NOW,
    }),
    'dormant',
  );
});

test('classifies returning between 3 and 13 quiet days', () => {
  assert.equal(
    classifyEngagement({
      completedSessionCount: 4,
      streak: 0,
      lastCompletedPracticeDay: '2026-12-20',
      now: NOW,
    }),
    'returning',
  );
});

test('classifies at-risk streak protection', () => {
  assert.equal(
    classifyEngagement({
      completedSessionCount: 8,
      streak: 4,
      lastCompletedPracticeDay: '2026-12-25',
      completedEndedAtIso: ['2026-12-25T12:00:00'],
      now: NOW,
    }),
    'at_risk',
  );
});

test('classifies building habit with streak', () => {
  assert.equal(
    classifyEngagement({
      completedSessionCount: 10,
      streak: 4,
      lastCompletedPracticeDay: '2026-12-27',
      completedEndedAtIso: ['2026-12-27T12:00:00', '2026-12-26T12:00:00'],
      now: NOW,
    }),
    'building_habit',
  );
});

test('encouragement copy exists for every state', () => {
  for (const state of [
    'new',
    'active',
    'building_habit',
    'at_risk',
    'returning',
    'dormant',
  ]) {
    assert.ok(engagementEncouragement(state).length > 8, state);
  }
});