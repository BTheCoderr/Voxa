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
import { DAILY_LIMITS } from '@/lib/purchases/plans';
import {
  buyPlan,
  restorePlus,
  trackPaywallViewed,
  usePaywall,
  usePlus,
  type StoreOutcome,
} from '@/lib/purchases/revenuecat';

const BENEFITS = [
  `${DAILY_LIMITS.plus.coachReplies} coach replies a day instead of ${DAILY_LIMITS.free.coachReplies}`,
  `${DAILY_LIMITS.plus.voicePlays} voice plays a day instead of ${DAILY_LIMITS.free.voicePlays}`,
];

const NOTICES: Record<'buy' | 'restore', Partial<Record<StoreOutcome, string>>> = {
  buy: {
    pending: 'Your purchase is waiting for approval. Voxa Plus turns on once it goes through.',
    inactive: 'Your purchase finished, but Voxa Plus isn’t on yet. Tap Restore purchases to try again.',
    failed: 'The purchase didn’t go through. Check your connection and try again.',
  },
  restore: {
    inactive: 'We didn’t find an active Voxa Plus subscription on this store account.',
    failed: 'We couldn’t check your purchases. Check your connection and try again.',
  },
};

export default function PlusScreen() {
  const insets = useSafeAreaInsets();
  const { placement = 'profile' } = useLocalSearchParams<{ placement?: string }>();
  const plus = usePlus();
  const paywall = usePaywall();
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const plans = paywall?.plans ?? [];
  const selected =
    plans.find((plan) => plan.pkg.identifier === chosen) ??
    plans.find((plan) => plan.pkg.packageType === paywall?.config.defaultPlan) ??
    plans[0];

  const viewed = useRef(false);
  useEffect(() => {
    if (!paywall || plus || viewed.current) return;
    viewed.current = true;
    trackPaywallViewed(paywall.offering, placement);
    trackEvent('paywall_viewed', { placement, offering: paywall.offering.identifier });
  }, [paywall, placement, plus]);

  const run = async (action: 'buy' | 'restore', store: () => Promise<StoreOutcome>, plan?: string) => {
    if (busy) return;
    setBusy(action);
    setNotice(null);
    const outcome = await store();
    trackEvent(action === 'buy' ? 'plan_purchase' : 'plan_restore', {
      outcome,
      placement,
      plan: plan ?? null,
      offering: paywall?.offering.identifier ?? null,
    });
    setNotice(NOTICES[action][outcome] ?? null);
    setBusy(null);
  };

  const bottom = { paddingBottom: insets.bottom + spacing.md };

  return (
    <GradientBackground tone="plum">
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.top}>
          <BackButton icon="close" label="Close" />
          <VoxaText variant="lead" style={styles.product}>
            Voxa Plus
          </VoxaText>
        </View>
        <VoxaText variant="hero" accessibilityRole="header">
          {plus ? 'You’re on Voxa Plus' : 'More practice before it matters'}
        </VoxaText>
        {plus ? <VoiceWave style={styles.wave} /> : null}
        {BENEFITS.map((benefit) => (
          <View key={benefit} style={styles.benefit}>
            <Ionicons name="checkmark" size={24} color={brand.apricot} />
            <VoxaText variant="body" style={styles.flex}>
              {benefit}
            </VoxaText>
          </View>
        ))}
        {plus ? null : (
          <VoxaText variant="body">Guided lessons, corrections, recaps and history stay free.</VoxaText>
        )}

        {plus ? null : paywall === undefined ? (
          <ActivityIndicator color={brand.apricot} style={styles.loading} />
        ) : paywall === null ? (
          <VoxaText variant="body" style={styles.loading}>
            Plans aren’t available right now. You can keep practicing for free.
          </VoxaText>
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
                      {plan.name}
                    </VoxaText>
                    {plan.savingsPercent ? (
                      <VoxaText variant="caption">{plan.savingsPercent}% less than paying monthly</VoxaText>
                    ) : null}
                    {plan.firstPeriodPrice ? (
                      <VoxaText variant="caption">
                        First {plan.period} {plan.firstPeriodPrice}
                      </VoxaText>
                    ) : null}
                  </View>
                  <VoxaText variant="lead" style={styles.bold}>
                    {plan.pkg.product.priceString}/{plan.period}
                  </VoxaText>
                </Pressable>
              );
            })}
            <VoxaText variant="caption">
              Renews automatically until you cancel. Cancel in your store account settings at least 24 hours before it
              renews.
            </VoxaText>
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
          <VoxaButton title="Keep practicing" onPress={() => router.back()} />
        ) : (
          <>
            <VoxaText variant="body" style={[styles.center, styles.bold]}>
              {selected.trial ? `${selected.trial} free trial, then ` : ''}
              {selected.firstPeriodPrice ? `${selected.firstPeriodPrice} for the first ${selected.period}, then ` : ''}
              {selected.pkg.product.priceString}/{selected.period}
            </VoxaText>
            <VoxaButton
              title={selected.trial ? 'Start free trial' : 'Get Voxa Plus'}
              loading={busy === 'buy'}
              disabled={busy !== null}
              onPress={() => void run('buy', () => buyPlan(selected.pkg), selected.name)}
            />
          </>
        )}
        {plus ? null : (
          <View style={styles.links}>
            <TextLink
              title={busy === 'restore' ? 'Restoring…' : 'Restore purchases'}
              onPress={() => void run('restore', restorePlus)}
            />
            <TextLink title="Terms" onPress={() => router.push('/legal/terms')} />
            <TextLink title="Privacy" onPress={() => router.push('/legal/privacy')} />
          </View>
        )}
      </View>
    </GradientBackground>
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
