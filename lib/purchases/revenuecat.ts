import { useEffect, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import Purchases, {
  INTRO_ELIGIBILITY_STATUS,
  LOG_LEVEL,
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesOffering,
  type PurchasesPackage,
} from 'react-native-purchases';

import { env } from '@/lib/env';
import {
  buildPlans,
  PLUS_ENTITLEMENT,
  readPaywallConfig,
  type Membership,
  type PaywallConfig,
  type Plan,
} from '@/lib/purchases/plans';
import { clearTrialReminder } from '@/lib/reminders/reminders';

let configured = false;
/** The signed-in Voxa account. */
let accountId: string | null = null;

export function configureRevenueCat(): void {
  if (Platform.OS === 'web') return;
  if (configured) return;

  const apiKey =
    Platform.OS === 'ios'
      ? env.revenueCatIos
      : Platform.OS === 'android'
        ? env.revenueCatAndroid
        : '';

  if (!apiKey) {
    return;
  }

  Purchases.setLogLevel(__DEV__ ? LOG_LEVEL.DEBUG : LOG_LEVEL.ERROR);
  Purchases.configure({ apiKey });
  configured = true;
  Purchases.addCustomerInfoUpdateListener(updatePlus);
  void Purchases.getCustomerInfo()
    .then(updatePlus)
    .catch(() => undefined);
}

/** Purchases follow the Voxa account, which is also how the server recognizes a Plus member. */
export async function logInRevenueCat(appUserId: string): Promise<void> {
  if (!configured || !appUserId) return;
  accountId = appUserId;
  try {
    updatePlus((await Purchases.logIn(appUserId)).customerInfo);
  } catch {
    // Offline: the SDK keeps its cached plan, and the next launch tries again.
  }
}

export async function logOutRevenueCat(): Promise<void> {
  if (!configured) return;
  accountId = null;
  try {
    updatePlus(await Purchases.logOut());
  } catch {
    // Already signed out.
  }
}

// ─── Voxa Plus membership ────────────────────────────────────────────────────

/** Null without Voxa Plus. */
let membership: Membership | null = null;
const plusListeners = new Set<() => void>();

function hasPlus(info: CustomerInfo): boolean {
  return Boolean(info.entitlements.active[PLUS_ENTITLEMENT]);
}

function updatePlus(info: CustomerInfo): void {
  const plus = info.entitlements.active[PLUS_ENTITLEMENT];
  const next = plus
    ? {
        trial: plus.periodType === 'TRIAL',
        willRenew: plus.willRenew,
        billingIssue: plus.billingIssueDetectedAt !== null,
        endsAt: plus.expirationDate,
      }
    : null;
  if (!next?.trial || !next.willRenew) void clearTrialReminder().catch(() => undefined);
  if (JSON.stringify(next) === JSON.stringify(membership)) return;
  membership = next;
  plusListeners.forEach((listener) => listener());
}

function subscribeToPlus(listener: () => void): () => void {
  plusListeners.add(listener);
  return () => plusListeners.delete(listener);
}

/** For what the app shows. The server checks the plan itself before it gives anyone higher limits. */
export function usePlus(): boolean {
  return useMembership() !== null;
}

export function useMembership(): Membership | null {
  return useSyncExternalStore(subscribeToPlus, () => membership, () => null);
}

// ─── Plans ───────────────────────────────────────────────────────────────────

export type Paywall = {
  offering: PurchasesOffering;
  plans: Plan<PurchasesPackage>[];
  config: PaywallConfig;
};

/** Null when there is nothing to buy: no store key, no approved products, or no connection. */
async function fetchPaywall(): Promise<Paywall | null> {
  if (!configured) return null;
  try {
    const offering = (await Purchases.getOfferings()).current;
    if (!offering) return null;

    const withIntro = offering.availablePackages
      .filter((pkg) => pkg.product.introPrice)
      .map((pkg) => pkg.product.identifier);
    const eligibility = withIntro.length
      ? await Purchases.checkTrialOrIntroductoryPriceEligibility(withIntro)
      : {};
    const eligible = new Set(
      withIntro.filter(
        (id) => eligibility[id]?.status === INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE,
      ),
    );

    const plans = buildPlans(offering.availablePackages, eligible);
    return plans.length ? { offering, plans, config: readPaywallConfig(offering.metadata) } : null;
  } catch {
    return null;
  }
}

/** `undefined` while loading. Everything that leads to the Plus screen hides unless this has plans. */
export function usePaywall(): Paywall | null | undefined {
  const [paywall, setPaywall] = useState<Paywall | null>();

  useEffect(() => {
    let active = true;
    void fetchPaywall().then((next) => {
      if (active) setPaywall(next);
    });
    return () => {
      active = false;
    };
  }, []);

  return paywall;
}

/** RevenueCat needs this to count views of a paywall it didn't draw, including in experiments. */
export function trackPaywallViewed(offering: PurchasesOffering, placement: string): void {
  void Purchases.trackCustomPaywallImpression({ paywallId: placement, offering }).catch(() => undefined);
}

// ─── Buying ──────────────────────────────────────────────────────────────────

/** `inactive`: the store finished without an error, but there is no Plus membership. */
export type StoreOutcome = 'active' | 'inactive' | 'cancelled' | 'pending' | 'failed';

/**
 * The first log-in fails without a connection. Someone who then bought a plan would pay while the
 * server still finds no plan for their account, so the store only opens once the two are linked.
 */
async function linkAccount(): Promise<void> {
  if (!accountId) throw new Error('Not signed in');
  if ((await Purchases.getAppUserID()) !== accountId) updatePlus((await Purchases.logIn(accountId)).customerInfo);
}

export async function buyPlan(pkg: PurchasesPackage): Promise<StoreOutcome> {
  try {
    await linkAccount();
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    updatePlus(customerInfo);
    return hasPlus(customerInfo) ? 'active' : 'inactive';
  } catch (e) {
    const code = (e as { code?: string } | null)?.code;
    if (code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return 'cancelled';
    if (code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return 'pending';
    return 'failed';
  }
}

export async function restorePlus(): Promise<StoreOutcome> {
  try {
    await linkAccount();
    const info = await Purchases.restorePurchases();
    updatePlus(info);
    return hasPlus(info) ? 'active' : 'inactive';
  } catch {
    return 'failed';
  }
}

export async function manageSubscription(): Promise<void> {
  await Purchases.showManageSubscriptions();
}
