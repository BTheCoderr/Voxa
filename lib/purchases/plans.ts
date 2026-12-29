/** Voxa Plus rules, free of React Native imports so they can be unit tested. */

export const PLUS_ENTITLEMENT = 'voxa_plus';

/** Shown on the Plus screen. Must match the server defaults in `supabase/functions`. */
export const DAILY_LIMITS = {
  free: { coachReplies: 12, voicePlays: 15 },
  plus: { coachReplies: 60, voicePlays: 40 },
} as const;

/** The parts of a RevenueCat package this file needs. */
export type PlanPackage = {
  identifier: string;
  packageType: string;
  product: {
    identifier: string;
    price: number;
    priceString: string;
    introPrice: { price: number; periodUnit: string; periodNumberOfUnits: number } | null;
  };
};

const PLAN_TYPES = {
  ANNUAL: { name: 'Yearly', period: 'year', months: 12 },
  MONTHLY: { name: 'Monthly', period: 'month', months: 1 },
  WEEKLY: { name: 'Weekly', period: 'week', months: null },
} as const;

export type Plan<P extends PlanPackage = PlanPackage> = {
  pkg: P;
  name: string;
  period: string;
  /** Compared with paying monthly for the same time. */
  savingsPercent: number | null;
  /** "7-day", when the plan starts with a free trial this person can still use. */
  trial: string | null;
};

/** Longest first. A package Voxa can't describe honestly, such as a lifetime one, is left out. */
export function buildPlans<P extends PlanPackage>(
  packages: readonly P[],
  trialEligible: ReadonlySet<string>,
): Plan<P>[] {
  const monthly = packages.find((pkg) => pkg.packageType === 'MONTHLY')?.product.price;

  return Object.entries(PLAN_TYPES).flatMap(([type, { name, period, months }]) => {
    const pkg = packages.find((candidate) => candidate.packageType === type);
    if (!pkg) return [];
    const savings = monthly && months && months > 1 ? Math.floor((1 - pkg.product.price / (monthly * months)) * 100) : 0;
    const intro = pkg.product.introPrice;
    const freeTrial = intro?.price === 0 && trialEligible.has(pkg.product.identifier);
    return [
      {
        pkg,
        name,
        period,
        savingsPercent: savings > 0 ? savings : null,
        trial: freeTrial ? `${intro.periodNumberOfUnits}-${intro.periodUnit.toLowerCase()}` : null,
      },
    ];
  });
}

/**
 * What an A/B test can change without an app update. Each variant is a RevenueCat offering, and these
 * are keys in that offering's metadata.
 */
export type PaywallConfig = {
  /** `open_after_first_practice`: true opens the Plus screen once, when the first recap is closed. */
  openAfterFirstPractice: boolean;
  /** `default_plan`: the plan selected when the screen opens. */
  defaultPlan: 'ANNUAL' | 'MONTHLY' | 'WEEKLY';
};

export function readPaywallConfig(metadata: Record<string, unknown> | null | undefined): PaywallConfig {
  const plan = String(metadata?.default_plan ?? '').toUpperCase();
  return {
    openAfterFirstPractice: metadata?.open_after_first_practice === true,
    defaultPlan: plan === 'MONTHLY' || plan === 'WEEKLY' ? plan : 'ANNUAL',
  };
}
