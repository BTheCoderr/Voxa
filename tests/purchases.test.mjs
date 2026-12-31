/** The app's store code with a made-up RevenueCat: buying, restoring and following the account. */
import assert from 'node:assert/strict';
import test from 'node:test';

import { code, loadAppModules } from './helpers/app-modules.mjs';

const store = {};
globalThis.__store = store;
loadAppModules({
  react: code('export const useEffect = () => {}; export const useState = (v) => [v, () => {}]; export const useSyncExternalStore = (_s, read) => read();'),
  'react-native': code("export const Platform = { OS: 'ios' };"),
  'react-native-purchases': code(`
    export default globalThis.__store;
    export const INTRO_ELIGIBILITY_STATUS = { INTRO_ELIGIBILITY_STATUS_ELIGIBLE: 2 };
    export const LOG_LEVEL = { DEBUG: 'DEBUG', ERROR: 'ERROR' };
    export const PURCHASES_ERROR_CODE = { PURCHASE_CANCELLED_ERROR: '1', PAYMENT_PENDING_ERROR: '20' };`),
  '@/lib/env': code("export const env = { revenueCatIos: 'made-up' };"),
  '@/lib/reminders/reminders': code('export const clearTrialReminder = async () => {};'),
});
globalThis.__DEV__ = false;

const info = (plus) => ({ entitlements: { active: plus ? { voxa_plus: plus } : {} } });
const PLUS = { periodType: 'NORMAL', willRenew: true, billingIssueDetectedAt: null, expirationDate: '2027-01-31T00:00:00Z' };
let online = true;
let appUser = 'anonymous';
const done = [];
Object.assign(store, {
  setLogLevel() {},
  configure() {},
  addCustomerInfoUpdateListener() {},
  getCustomerInfo: async () => info(),
  getAppUserID: async () => appUser,
  logIn: async (id) => {
    if (!online) throw new Error('offline');
    appUser = id;
    return { customerInfo: info() };
  },
  logOut: async () => {
    appUser = 'anonymous';
    return info();
  },
  purchasePackage: async () => {
    done.push(`buy as ${appUser}`);
    return { customerInfo: info(PLUS) };
  },
  restorePurchases: async () => {
    done.push(`restore as ${appUser}`);
    return info(PLUS);
  },
});

const purchases = await import('../lib/purchases/revenuecat.ts');
purchases.configureRevenueCat();

test('a plan is never bought or restored before it can be tied to the Voxa account', async () => {
  online = false;
  await purchases.logInRevenueCat('learner');
  assert.equal(await purchases.buyPlan({}), 'failed');
  assert.equal(await purchases.restorePlus(), 'failed');
  assert.deepEqual(done, []);

  online = true;
  assert.equal(await purchases.buyPlan({}), 'active');
  assert.equal(await purchases.restorePlus(), 'active');
  assert.deepEqual(done, ['buy as learner', 'restore as learner']);
});

test('signing out ends Plus on the phone, and the next account starts without it', async () => {
  assert.equal(purchases.usePlus(), true);
  await purchases.logOutRevenueCat();
  assert.equal(purchases.usePlus(), false);
  assert.equal(await purchases.buyPlan({}), 'failed');
  await purchases.logInRevenueCat('someone-else');
  assert.equal(purchases.usePlus(), false);
});

test('cancelling, waiting for approval, failing and finding nothing are told apart', async () => {
  const outcomes = { 1: 'cancelled', 20: 'pending', 2: 'failed' };
  for (const [code, outcome] of Object.entries(outcomes)) {
    store.purchasePackage = async () => {
      throw { code };
    };
    assert.equal(await purchases.buyPlan({}), outcome);
  }
  store.purchasePackage = async () => ({ customerInfo: info() });
  assert.equal(await purchases.buyPlan({}), 'inactive');
  store.restorePurchases = async () => info();
  assert.equal(await purchases.restorePlus(), 'inactive');
});

test('a trial, a stopped renewal and a failed payment reach the Plus screen', async () => {
  store.restorePurchases = async () => info({ ...PLUS, periodType: 'TRIAL', willRenew: false, billingIssueDetectedAt: '2027-01-01' });
  await purchases.restorePlus();
  assert.deepEqual(purchases.useMembership(), { trial: true, willRenew: false, billingIssue: true, endsAt: PLUS.expirationDate });
});
