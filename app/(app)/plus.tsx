import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/ui/BackButton';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoiceWave } from '@/components/ui/VoiceWave';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { brand, plumPalette, radii, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { useAuth } from '@/lib/auth/AuthContext';
import { useFreePracticeKind } from '@/lib/purchases/freePractice';
import { describeMembership, formatPlanDate, type buildPlans, PLUS_DAILY } from '@/lib/purchases/plans';
import {
  buyPlan,
  manageSubscription,
  restorePlus,
  trackPaywallViewed,
  useMembership,
  usePaywall,
  usePlus,
  type StoreOutcome,
} from '@/lib/purchases/revenuecat';
import { planTrialReminder } from '@/lib/reminders/plan';
import { hasTrialReminder, remindersSupported, setTrialReminder } from '@/lib/reminders/reminders';
import { t, tn } from '@/lib/i18n/core';
import { perf, startTimer } from '@/lib/perf/perf';

const DAY_MS = 24 * 60 * 60 * 1000;

const BENEFITS = [
  t('Practice with your coach every day, up to {coachReplies} replies', { coachReplies: PLUS_DAILY.coachReplies }),
  t('Hear up to {voicePlays} replies and phrases aloud a day', { voicePlays: PLUS_DAILY.voicePlays }),
];

const NOTICES: Record<'buy' | 'restore', Partial<Record<StoreOutcome, string>>> = {
  buy: {
    pending: t('Your purchase is waiting for approval. Voxa Plus turns on once it goes through.'),
    inactive: t('Your purchase finished, but Voxa Plus isn’t on yet. Tap Restore purchases to try again.'),
    failed: t('The purchase didn’t go through. Check your connection and try again.'),
  },
  restore: {
    inactive: t('We didn’t find an active Voxa Plus subscription on this store account.'),
    failed: t('We couldn’t check your purchases. Check your connection and try again.'),
  },
};

export default function PlusScreen() {
  const insets = useSafeAreaInsets();
  const { placement = 'profile' } = useLocalSearchParams<{ placement?: string }>();
  const plus = usePlus();
  const membership = useMembership();
  const paywall = usePaywall();
  const { session } = useAuth();
  const freeKind = useFreePracticeKind(session?.access_token);
  const [openedAt] = useState(() => Date.now());
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const plans = paywall?.plans ?? [];
  const selected =
    plans.find((plan) => plan.pkg.identifier === chosen) ??
    plans.find((plan) => plan.pkg.packageType === paywall?.config.defaultPlan) ??
    plans[0];

  const [loading] = useState(() => startTimer('paywall', { placement }));
  useEffect(() => {
    if (plus || paywall === undefined) return;
    loading.end(paywall !== null, {}, 'no_plans');
  }, [loading, paywall, plus]);
  // Closing the screen while it still loads. For a member there is nothing to load.
  const stillLoading = useRef(true);
  useEffect(() => {
    stillLoading.current = !plus && paywall === undefined;
  }, [paywall, plus]);
  useEffect(
    () => () => {
      if (stillLoading.current) loading.end(false, {}, 'left');
    },
    [loading],
  );

  const viewed = useRef(false);
  useEffect(() => {
    if (!paywall || plus || viewed.current) return;
    viewed.current = true;
    trackPaywallViewed(paywall.offering, placement);
    trackEvent('paywall_viewed', { placement, offering: paywall.offering.identifier, ...perf.summary() });
  }, [paywall, placement, plus]);

  const run = async (action: 'buy' | 'restore', store: () => Promise<StoreOutcome>, plan?: string, trial = false) => {
    if (busy) return;
    setBusy(action);
    setNotice(null);
    const outcome = await store();
    trackEvent(action === 'buy' ? 'plan_purchase' : 'plan_restore', {
      outcome,
      placement,
      plan: plan ?? null,
      trial,
      offering: paywall?.offering.identifier ?? null,
      ...perf.summary(),
    });
    setNotice(NOTICES[action][outcome] ?? null);
    setBusy(null);
  };

  const bottom = { paddingBottom: insets.bottom + spacing.md };

  return (
    <GradientBackground tone="plum">
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.top}>
          <BackButton icon="close" label={t('Close')} />
          <VoxaText variant="lead" style={styles.product}>{t('Voxa Plus')}</VoxaText>
        </View>
        <VoxaText variant="hero" accessibilityRole="header">
          {plus ? t('You’re on Voxa Plus') : t('More practice before it matters')}
        </VoxaText>
        {plus ? <VoiceWave style={styles.wave} /> : null}
        {membership ? <VoxaText variant="lead">{describeMembership(membership)}</VoxaText> : null}
        {membership?.trial && membership.willRenew && membership.endsAt ? (
          <TrialReminder endsAt={membership.endsAt} />
        ) : null}
        {BENEFITS.map((benefit) => (
          <View key={benefit} style={styles.benefit}>
            <Ionicons name="checkmark" size={24} color={brand.apricot} />
            <VoxaText variant="body" style={styles.flex}>
              {benefit}
            </VoxaText>
          </View>
        ))}
        {plus ? null : (
          <VoxaText variant="body">
            {freeKind === 'daily'
              ? t('Free for everyone: one practice a day, guided lessons, saved phrases and your history.')
              : t('Free for everyone: your first practice, guided lessons, saved phrases and your history.')}
          </VoxaText>
        )}

        {plus ? null : paywall === undefined ? (
          <ActivityIndicator color={brand.apricot} style={styles.loading} />
        ) : paywall === null ? (
          <VoxaText variant="body" style={styles.loading}>{t('Plans aren’t available right now. Guided lessons and your history are still open.')}</VoxaText>
        ) : (
          <View accessibilityRole="radiogroup" style={styles.plans}>
            {plans.map((plan) => {
              const on = plan === selected;
              return (
                <Pressable
                  key={plan.pkg.identifier}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on, disabled: busy !== null }}
                  disabled={busy !== null}
                  onPress={() => setChosen(plan.pkg.identifier)}
                  style={[styles.plan, on && styles.planOn]}>
                  <Ionicons
                    name={on ? 'radio-button-on' : 'radio-button-off'}
                    size={24}
                    color={on ? brand.apricot : plumPalette.controlLine}
                  />
                  <View style={styles.flex}>
                    <VoxaText variant="lead" style={styles.bold}>
                      {t(plan.name)}
                    </VoxaText>
                    {plan.savingsPercent ? (
                      <VoxaText variant="caption">{t('{savingsPercent}% less than paying monthly', { savingsPercent: plan.savingsPercent })}</VoxaText>
                    ) : null}
                    {plan.firstPeriodPrice ? (
                      <VoxaText variant="caption">{firstPeriodLabel(plan.period, plan.firstPeriodPrice)}</VoxaText>
                    ) : null}
                  </View>
                  <VoxaText variant="lead" style={styles.bold}>
                    {pricePer(plan.pkg.product.priceString, plan.period)}
                  </VoxaText>
                </Pressable>
              );
            })}
            {selected?.trialDays ? (
              <VoxaText variant="body">
                {t('You pay nothing today. If you start now, the trial ends on {date}.', {
                  date: formatPlanDate(new Date(openedAt + selected.trialDays * DAY_MS)),
                })}
                {remindersSupported && selected.trialDays > 2
                  ? ` ${t('You can ask Voxa to remind you two days before.')}`
                  : ''}
              </VoxaText>
            ) : null}
            <VoxaText variant="caption">{t('Renews automatically until you cancel. Cancel in your store account settings at least 24 hours before it renews.')}</VoxaText>
          </View>
        )}
      </ScrollView>

      <View style={[styles.actions, bottom]}>
        {notice ? (
          <VoxaText variant="body" accessibilityLiveRegion="polite" style={styles.center}>
            {notice}
          </VoxaText>
        ) : null}
        {plus || !selected ? (
          <>
            <VoxaButton title={t('Keep practicing')} onPress={() => router.back()} />
            {plus ? (
              <VoxaButton
                title={t('Change or cancel plan')}
                variant="plain"
                onPress={() => {
                  trackEvent('plan_manage_opened', { source: 'plus' });
                  void manageSubscription().catch(() =>
                    setNotice(t('We couldn’t open your plan. You can manage it in your store account settings.')),
                  );
                }}
              />
            ) : null}
          </>
        ) : (
          <>
            <VoxaText variant="body" style={[styles.center, styles.bold]}>
              {offerLine(selected)}
            </VoxaText>
            <VoxaButton
              title={selected.trial ? t('Start free trial') : t('Get Voxa Plus')}
              loading={busy === 'buy'}
              disabled={busy !== null}
              onPress={() => void run('buy', () => buyPlan(selected.pkg), selected.name, Boolean(selected.trial))}
            />
          </>
        )}
        {plus ? null : (
          <View style={styles.links}>
            <TextLink
              title={busy === 'restore' ? t('Restoring…') : t('Restore purchases')}
              onPress={() => void run('restore', restorePlus)}
            />
            <TextLink title={t('Terms')} onPress={() => router.push('/legal/terms')} />
            <TextLink title={t('Privacy')} onPress={() => router.push('/legal/privacy')} />
          </View>
        )}
      </View>
    </GradientBackground>
  );
}

const pricePer = (price: string, period: string) =>
  period === 'week'
    ? t('{price}/week', { price })
    : period === 'month'
      ? t('{price}/month', { price })
      : t('{price}/year', { price });

const firstPeriodLabel = (period: string, price: string) =>
  period === 'week'
    ? t('First week {price}', { price })
    : period === 'month'
      ? t('First month {price}', { price })
      : t('First year {price}', { price });

/** Everything someone will pay, in one sentence, next to the button. */
function offerLine({ firstPeriodPrice, period, pkg, trial, trialDays }: Omit<ReturnType<typeof buildPlans>[number], 'name'>): string {
  const price = pricePer(pkg.product.priceString, period);
  if (trial && trialDays) return tn(trialDays, '{count}-day free trial, then {price}', '{count}-day free trial, then {price}', { price });
  if (trial) return t('Free trial, then {price}', { price });
  if (!firstPeriodPrice) return price;
  return t('{offer}, then {price}', { offer: firstPeriodLabel(period, firstPeriodPrice), price });
}

function TrialReminder({ endsAt }: { endsAt: string }) {
  const [state, setState] = useState<'off' | 'on' | 'blocked'>('off');
  useEffect(() => {
    void hasTrialReminder(endsAt).then((on) => setState(on ? 'on' : 'off'));
  }, [endsAt]);

  const reminder = remindersSupported ? planTrialReminder(endsAt) : null;
  if (!reminder) return null;
  if (state === 'on') {
    return <VoxaText variant="body">{t('We’ll remind you on {date}.', { date: formatPlanDate(reminder.date) })}</VoxaText>;
  }
  return (
    <>
      <VoxaButton
        title={t('Remind me before it ends')}
        variant="ghost"
        onPress={() => void setTrialReminder(endsAt).then((on) => setState(on ? 'on' : 'blocked'))}
      />
      {state === 'blocked' ? (
        <VoxaText variant="caption" accessibilityLiveRegion="polite">{t('Notifications are off for Voxa. Allow them in your phone’s Settings, then try again.')}</VoxaText>
      ) : null}
    </>
  );
}

function TextLink({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={styles.link}>
      <VoxaText variant="caption" style={styles.linkText}>
        {title}
      </VoxaText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  center: { textAlign: 'center' },
  body: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  product: {
    color: brand.apricot,
    fontWeight: '700',
  },
  wave: {
    marginVertical: spacing.xs,
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  loading: {
    marginTop: spacing.lg,
  },
  plans: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  plan: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: plumPalette.line,
  },
  planOn: {
    borderColor: brand.apricot,
  },
  actions: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: plumPalette.line,
  },
  links: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    columnGap: spacing.xl,
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
  },
  linkText: {
    textDecorationLine: 'underline',
  },
});
