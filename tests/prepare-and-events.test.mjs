import assert from 'node:assert/strict';
import test from 'node:test';

import { getEventStatus, getPracticeEvent, PRACTICE_EVENTS } from '../constants/events.ts';
import { getScenario } from '../constants/scenarios.ts';
import { SITUATIONS } from '../constants/situations.ts';
import { finishEventStep, readEventProgress } from '../lib/events/progress.ts';
import { addDays, daysUntil, EMPTY_PLAN, nextStep, planSteps, readPlan, whenLabel } from '../lib/prepare/plan.ts';
import { buildPracticeWeek } from '../lib/progress/practiceWeek.ts';
import { buildWeekSummary, readWeeklyGoal, weeklyGoalLine } from '../lib/progress/weekSummary.ts';
import { planEventReminder } from '../lib/reminders/plan.ts';

test('there are ten events, none is open yet, and all fit Apple’s limits', () => {
  assert.equal(PRACTICE_EVENTS.length, 10);
  assert.equal(new Set(PRACTICE_EVENTS.map(({ slug }) => slug)).size, 10);
  for (const event of PRACTICE_EVENTS) {
    assert.match(event.slug, /^[a-z0-9-]+$/);
    assert.ok((event.storeName ?? event.name).length <= 30, event.name);
    assert.ok(event.short.length <= 50, event.short);
    assert.ok(event.long.length <= 120, `${event.name}: ${event.long.length}`);
    assert.equal(getEventStatus(event), 'unscheduled');
    assert.ok(event.objectives.length >= 3 && event.steps.length >= 3);
    for (const step of event.steps) {
      assert.ok(getScenario(step.scenarioId), step.title);
      assert.ok(`${step.focus} ${step.mission}`.length < 400);
    }
  }
});

test('an event opens and ends by itself', () => {
  const event = { ...getPracticeEvent('airport-english'), schedule: { start: '2027-02-01T00:00:00-05:00', end: '2027-02-14T23:59:59-05:00' } };
  const at = (iso) => getEventStatus(event, Date.parse(iso));
  assert.equal(at('2027-01-31T12:00:00Z'), 'upcoming');
  assert.equal(at('2027-02-01T05:00:00Z'), 'open');
  assert.equal(at('2027-02-15T06:00:00Z'), 'ended');
});

test('event progress survives odd data and counts a repeated step once', () => {
  assert.deepEqual(readEventProgress('{"a":[0],"b":"x"}'), { a: [0] });
  assert.deepEqual(readEventProgress('oops'), {});
  assert.deepEqual(finishEventStep({ 'a:french': [0] }, 'a', 'french', 0), { 'a:french': [0] });
});

test('every situation has follow-up questions that change the practices', () => {
  assert.equal(SITUATIONS.length, 9);
  for (const situation of SITUATIONS) {
    assert.ok(getScenario(situation.scenarioId), situation.id);
    assert.ok(situation.followUps.length >= 1);
    const [question] = situation.followUps;
    const titles = question.options.map((option) =>
      planSteps({ ...EMPTY_PLAN, situation: situation.id, answers: { [question.id]: option.id } })[1].title,
    );
    assert.equal(new Set(titles).size, question.options.length, situation.id);
  }
});

test('goals and experience shape the plan, and progress moves on', () => {
  const plan = { ...EMPTY_PLAN, situation: 'job_interview', experience: 'first', goals: ['calm'], done: { french: [0] } };
  const steps = planSteps(plan);
  assert.match(steps[0].mission, /first time/);
  assert.ok(steps.every(({ focus }) => /calm/i.test(focus)));
  assert.equal(nextStep(plan, 'french'), 1);
  assert.equal(nextStep(plan, 'spanish'), 0, 'another language keeps its own steps');
  assert.equal(nextStep({ ...plan, done: { french: steps.map((_, index) => index) } }, 'french'), null);
  assert.equal(planSteps({ ...plan, goals: [] })[0].focus, undefined);
});

test('a damaged plan is dropped and a bad date is ignored', () => {
  assert.equal(readPlan('{"situation":"nope"}'), null);
  assert.equal(readPlan('x'), null);
  assert.equal(readPlan('{"situation":"travel","date":"soon"}').date, null);
});

test('dates count calendar days, also across a clock change', () => {
  assert.equal(daysUntil('2027-03-15', '2027-03-13'), 2);
  assert.equal(addDays('2027-02-28', 1), '2027-03-01');
  assert.equal(whenLabel('2027-03-14', '2027-03-13'), 'Tomorrow');
  assert.equal(whenLabel('2027-03-12', '2027-03-13'), 'It has passed');
});

test('reminds the evening before, without details, and never late', () => {
  const reminder = planEventReminder('2027-03-15', new Date(2027, 2, 10));
  assert.equal(reminder.date.getDate(), 14);
  assert.equal(reminder.date.getHours(), 18);
  assert.equal(planEventReminder('2027-03-15', new Date(2027, 2, 14, 20)), null);
});

test('the weekly summary reports, and never invents an improvement', () => {
  const start = new Date(2027, 2, 8);
  const session = { started_at: new Date(2027, 2, 9, 10).toISOString(), ended_at: new Date(2027, 2, 9, 10, 5).toISOString() };
  const week = buildPracticeWeek([session], start, new Date(2027, 2, 10));
  assert.equal(weeklyGoalLine(1, week), 'Goal reached: 1 of 1 days.');
  assert.deepEqual(buildWeekSummary(week, null, []), []);
  const lines = buildWeekSummary(week, week, [{ status: 'new', targetPhrase: 'a' }, { status: 'recurring', targetPhrase: 'b' }]);
  assert.deepEqual(lines, ['Last week: 1 practice, 5 minutes.', 'Worth another try: “b”']);
  assert.equal(readWeeklyGoal('6'), null);
  assert.equal(readWeeklyGoal('3'), 3);
});

test('every event link in the registry and on the phone leads to that event', async () => {
  const { readFile } = await import('node:fs/promises');
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  // The router's own link reader, without the part that only exists on a phone.
  const Module = require('node:module');
  const load = Module._load;
  Module._load = (name, ...rest) => (name === 'expo-linking' ? { unwrapDevLaunchURL: (url) => url } : load(name, ...rest));
  const { extractExpoPathFromURL } = require('expo-router/build/fork/extractPathFromURL');

  const { scheme } = JSON.parse(await readFile(new URL('../app.json', import.meta.url), 'utf8')).expo;
  const registry = await readFile(new URL('../VOXA_EVENT_REGISTRY.md', import.meta.url), 'utf8');
  for (const { slug } of PRACTICE_EVENTS) {
    const link = `${scheme}://event/${slug}`;
    assert.equal(extractExpoPathFromURL([], link), `event/${slug}`);
    assert.equal(extractExpoPathFromURL([], `${link}/?utm=x`).split('?')[0].replace(/\/$/, ''), `event/${slug}`);
    assert.ok(registry.includes(`\`${link}\``), `${link} is not in the registry`);
    assert.match(slug, /^[a-z0-9-]+$/);
  }
  Module._load = load;
});
