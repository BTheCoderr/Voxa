import assert from 'node:assert/strict';
import test from 'node:test';

import { buildPlans, describeMembership, readPaywallConfig } from '../lib/purchases/plans.ts';

const pkg = (packageType, price, introPrice = null) => ({
  identifier: packageType,
  packageType,
  product: { identifier: packageType, price, priceString: `$${price}`, introPrice },
});
const week = { price: 0, periodUnit: 'DAY', periodNumberOfUnits: 7 };

test('puts the longest plan first and rounds the saving down', () => {
  const plans = buildPlans([pkg('MONTHLY', 7.99), pkg('LIFETIME', 99), pkg('ANNUAL', 49.99)], new Set());
  assert.deepEqual(plans.map((p) => [p.name, p.savingsPercent]), [['Yearly', 47], ['Monthly', null]]);
});

test('claims no saving without a monthly plan or when there is none', () => {
  assert.equal(buildPlans([pkg('ANNUAL', 49.99)], new Set())[0].savingsPercent, null);
  assert.equal(buildPlans([pkg('ANNUAL', 120), pkg('MONTHLY', 7.99)], new Set())[0].savingsPercent, null);
});

test('mentions a trial only when it is free and this person can use it', () => {
  const trial = (intro, eligible) => buildPlans([pkg('ANNUAL', 49.99, intro)], new Set(eligible))[0].trial;
  assert.equal(trial(week, ['ANNUAL']), '7-day');
  assert.equal(trial(week, []), null);
  assert.equal(trial({ ...week, price: 1.99 }, ['ANNUAL']), null);
});

test('shows a paid first week only to someone who can still get it', () => {
  const first = { price: 0.99, priceString: '$0.99', cycles: 1, periodUnit: 'WEEK', periodNumberOfUnits: 1 };
  const plan = (intro, eligible) => buildPlans([pkg('WEEKLY', 2.99, intro)], new Set(eligible))[0];
  assert.equal(plan(first, ['WEEKLY']).firstPeriodPrice, '$0.99');
  assert.equal(plan(first, ['WEEKLY']).trial, null);
  assert.equal(plan({ ...first, periodUnit: 'DAY', periodNumberOfUnits: 7 }, ['WEEKLY']).firstPeriodPrice, '$0.99');
  assert.equal(plan(first, []).firstPeriodPrice, null);
  // "First week" would be wrong for an offer that lasts longer.
  assert.equal(plan({ ...first, cycles: 4 }, ['WEEKLY']).firstPeriodPrice, null);
  assert.equal(plan(week, ['WEEKLY']).firstPeriodPrice, null);
});

test('without test settings, the Plus screen never opens by itself', () => {
  const quiet = { openAfterFirstPractice: false, defaultPlan: 'ANNUAL' };
  assert.deepEqual(readPaywallConfig(null), quiet);
  assert.deepEqual(readPaywallConfig({ open_after_first_practice: 'yes', default_plan: 'LIFETIME' }), quiet);
  assert.deepEqual(readPaywallConfig({ open_after_first_practice: true, default_plan: 'monthly' }), {
    openAfterFirstPractice: true,
    defaultPlan: 'MONTHLY',
  });
});

test('knows how many days a free trial lasts', () => {
  const days = (intro) => buildPlans([pkg('ANNUAL', 49.99, intro)], new Set(['ANNUAL']))[0].trialDays;
  assert.equal(days(week), 7);
  assert.equal(days({ ...week, periodUnit: 'WEEK', periodNumberOfUnits: 1 }), 7);
  assert.equal(days({ ...week, periodUnit: 'MONTH', periodNumberOfUnits: 1 }), null);
  assert.equal(days({ ...week, price: 1 }), null);
});

test('tells a member when they are charged next, or that they are not', () => {
  const at = { trial: false, willRenew: true, billingIssue: false, endsAt: '2027-01-10T12:00:00Z' };
  assert.match(describeMembership(at), /^Renews on /);
  assert.match(describeMembership({ ...at, willRenew: false }), /won’t renew/);
  assert.match(describeMembership({ ...at, trial: true }), /charged then unless you cancel/);
  assert.match(describeMembership({ ...at, trial: true, willRenew: false }), /won’t be charged/);
  assert.match(describeMembership({ ...at, willRenew: false, billingIssue: true }), /payment didn’t go through/);
  assert.equal(describeMembership({ ...at, endsAt: null }), 'Active.');
});
