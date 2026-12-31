import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAiConsent } from '@/components/practice/useAiConsent';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { ChoiceSheet } from '@/components/ui/ChoiceSheet';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { SettingRow } from '@/components/ui/SettingRow';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaSwitch } from '@/components/ui/VoxaSwitch';
import { VoxaText } from '@/components/ui/VoxaText';
import type { LaunchLanguage } from '@/constants/scenarios';
import { palette, spacing } from '@/constants/theme';
import { hasAiConsent, setAiConsent } from '@/lib/ai/consent';
import { trackEvent } from '@/lib/analytics/track';
import { getRemindersEnabled, remindersSupported, setRemindersEnabled } from '@/lib/reminders/reminders';
import { useAuth } from '@/lib/auth/AuthContext';
import { isGuest } from '@/lib/auth/guest';
import { deleteCurrentAccount } from '@/lib/auth/deleteAccount';
import { AppleDeleteCancelled } from '@/lib/auth/socialSignIn';
import { isDiagnosticsEnabled } from '@/lib/diagnostics/buildFlags';
import { AVAILABLE_LANGUAGES } from '@/lib/languages/available';
import { DEFAULT_LAUNCH_LANGUAGE, launchLanguageLabel } from '@/lib/learningPath/display';
import {
  getPreferredLanguage,
  getPreferredLevel,
  setPreferredLanguage,
  setPreferredLevel,
} from '@/lib/preferences/storage';
import {
  getComebackNudgesEnabled,
  setComebackNudgesEnabled,
} from '@/lib/practice/comeback';
import { describeMembership } from '@/lib/purchases/plans';
import { useMembership, usePaywall } from '@/lib/purchases/revenuecat';
import { practiceLevelDescription, practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import type { UserLevel } from '@/lib/realtime/types';
import { interfaceLanguage, t } from '@/lib/i18n/core';
import { INTERFACE_LANGUAGE_NAMES } from '@/lib/i18n/choose';
import { INTERFACE_LANGUAGES } from '@/lib/i18n/setup';
import { InterfaceLanguageSheet } from '@/components/settings/InterfaceLanguageSheet';

const LEVEL_CHOICES = (['beginner', 'intermediate', 'advanced'] as const).map((level) => ({
  id: level,
  label: practiceLevelLabel(level),
  hint: practiceLevelDescription(level),
}));

/** "Ada Lovelace" becomes AL; an email address uses its first letter. */
function initials(name: string): string {
  if (name.includes('@')) return name.slice(0, 1).toUpperCase();
  const words = name.split(/\s+/).filter(Boolean);
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  return [words[0], last].map((word) => word?.slice(0, 1) ?? '').join('').toUpperCase();
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut, initialized, reconnecting } = useAuth();
  const [practiceLanguage, setPracticeLanguage] = useState<LaunchLanguage>(DEFAULT_LAUNCH_LANGUAGE);
  const [practiceLevel, setPracticeLevelState] = useState<UserLevel>('intermediate');
  const [coachNudgesEnabled, setCoachNudgesEnabledState] = useState(true);
  const [remindersOn, setRemindersOn] = useState(false);
  const [aiSharing, setAiSharing] = useState(false);
  const membership = useMembership();
  const plus = membership !== null;
  const paywall = usePaywall();
  const { requestAiConsent, consentScreen } = useAiConsent();
  const [sheet, setSheet] = useState<'language' | 'level' | 'app' | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const confirmDeleteAccount = useCallback(() => {
    if (!user || deletingAccount) return;

    Alert.alert(
      t('Delete Voxa account?'),
      t('This permanently deletes your Voxa account, synced practice history, and progress, and clears practice data on this device. This cannot be undone.') +
        (plus ? ' ' + t('It does not cancel Voxa Plus. Cancel that in your store account settings.') : ''),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Delete account'),
          style: 'destructive',
          onPress: () => {
            setDeletingAccount(true);
            void deleteCurrentAccount()
              .then(({ appleStillLinked }) => {
                Alert.alert(
                  t('Account deleted'),
                  t('Your Voxa account has been permanently deleted.') +
                    (appleStillLinked
                      ? ' ' + t('To disconnect Voxa from Apple too, open iPhone Settings, tap your name, then Sign in with Apple.')
                      : ''),
                );
              })
              .catch((error: unknown) => {
                if (error instanceof AppleDeleteCancelled) return;
                const message = error instanceof Error ? error.message : t('Please try again.');
                Alert.alert(t('Could not delete account'), message);
              })
              .finally(() => setDeletingAccount(false));
          },
        },
      ],
    );
  }, [deletingAccount, plus, user]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const language = (await getPreferredLanguage()) ?? DEFAULT_LAUNCH_LANGUAGE;
        const [level, nudgesEnabled, aiConsent, reminders] = await Promise.all([
          getPreferredLevel(language),
          getComebackNudgesEnabled(),
          hasAiConsent(),
          getRemindersEnabled(),
        ]);
        if (!active) return;
        setPracticeLanguage(language);
        setPracticeLevelState(level);
        setCoachNudgesEnabledState(nudgesEnabled);
        setAiSharing(aiConsent);
        setRemindersOn(reminders);
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const selectLanguage = async (next: LaunchLanguage) => {
    trackEvent('learning_path_selected', { language: next });
    await setPreferredLanguage(next);
    setPracticeLanguage(next);
    setPracticeLevelState(await getPreferredLevel(next));
  };

  const guest = isGuest(user);
  const fullName: unknown = user?.user_metadata?.full_name;
  const displayName =
    typeof fullName === 'string' && fullName.trim() ? fullName.trim() : (user?.email ?? t('Your account'));

  if (!initialized) {
    return (
      <GradientBackground>
        <View style={[styles.container, styles.centered, { paddingTop: insets.top + spacing.xl }]}>
          <ActivityIndicator />
          <VoxaText variant="muted">{t('Loading account…')}</VoxaText>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      {consentScreen}
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}>
        <VoxaText variant="hero" accessibilityRole="header">{t('Profile')}</VoxaText>

        {user && !guest ? (
          <View style={styles.identity}>
            <View style={styles.avatar}>
              <VoxaText variant="title" style={styles.initials}>
                {initials(displayName)}
              </VoxaText>
            </View>
            <View style={styles.identityCopy}>
              <VoxaText variant="lead" style={styles.name}>
                {displayName}
              </VoxaText>
              {user.email && user.email !== displayName ? (
                <VoxaText variant="caption">{user.email}</VoxaText>
              ) : null}
            </View>
          </View>
        ) : (
          <GlassPanel style={styles.guest}>
            <VoxaText variant="body">
              {reconnecting
                ? t('Reconnecting to your account. Check your internet connection.')
                : guest
                  ? t('You’re practicing as a guest. Create a free account to keep your progress.')
                  : t('Practicing locally. Sign in whenever you want progress and history to follow you across devices.')}
            </VoxaText>
            <VoxaButton
              title={guest ? t('Create account') : t('Sign in')}
              onPress={() =>
                router.push({ pathname: '/(auth)/sign-in', params: guest ? { mode: 'sign_up' } : {} })
              }
            />
          </GlassPanel>
        )}

        <View style={styles.rows}>
          {membership ? (
            <SettingRow
              icon="star-outline"
              label={t('Voxa Plus')}
              value={describeMembership(membership)}
              onPress={() => router.push({ pathname: '/(app)/plus', params: { placement: 'profile' } })}
            />
          ) : paywall ? (
            <SettingRow
              icon="star-outline"
              label={t('Voxa Plus')}
              value={t('Practice with your coach every day')}
              onPress={() => router.push({ pathname: '/(app)/plus', params: { placement: 'profile' } })}
            />
          ) : null}
          <SettingRow
            icon="globe-outline"
            label={t('Language')}
            value={launchLanguageLabel(practiceLanguage)}
            onPress={() => setSheet('language')}
          />
          <SettingRow
            icon="layers-outline"
            label={t('Level')}
            value={practiceLevelLabel(practiceLevel)}
            onPress={() => setSheet('level')}
          />
          <SettingRow
            icon="options-outline"
            label={t('Coach settings')}
            value={t('Explanations, coaching style, listening and playback speed')}
            onPress={() => router.push('/(app)/coaching')}
          />
          {INTERFACE_LANGUAGES.length > 1 ? (
            <SettingRow
              icon="globe-outline"
              label={t('App language')}
              value={INTERFACE_LANGUAGE_NAMES[interfaceLanguage()]}
              onPress={() => setSheet('app')}
            />
          ) : null}
          <SettingRow icon="bookmark-outline" label={t('Saved phrases')} onPress={() => router.push('/(app)/phrases')} />
          {remindersSupported ? (
            <SettingRow
              icon="notifications-outline"
              label={t('Phone reminders')}
              value={t('An evening reminder on days you haven’t practiced. They stop after a week away.')}
              accessory={
                <VoxaSwitch
                  label={t('Phone reminders')}
                  value={remindersOn}
                  onChange={(enabled) => {
                    void setRemindersEnabled(enabled).then((on) => {
                      setRemindersOn(on);
                      if (enabled && !on) {
                        Alert.alert(t('Reminders are off'), t('Allow notifications for Voxa in your phone’s Settings.'), [
                          { text: t('Not now'), style: 'cancel' },
                          { text: t('Open Settings'), onPress: () => void Linking.openSettings() },
                        ]);
                      }
                    });
                  }}
                />
              }
            />
          ) : null}
          <SettingRow
            icon="bulb-outline"
            label={t('Suggestions on Practice')}
            value={t('One in-app nudge at a time for your weekly plan, streak or a few quiet days.')}
            accessory={
              <VoxaSwitch
                label={t('Suggestions on Practice')}
                value={coachNudgesEnabled}
                onChange={(enabled) => {
                  setCoachNudgesEnabledState(enabled);
                  void setComebackNudgesEnabled(enabled);
                }}
              />
            }
          />
          <SettingRow
            icon="sparkles-outline"
            label={t('Share practice with AI')}
            value={t('Needed for AI replies and hearing them aloud. Turn it off to stop sharing.')}
            accessory={
              <VoxaSwitch
                label={t('Share practice with AI')}
                value={aiSharing}
                onChange={(enabled) => {
                  if (enabled) void requestAiConsent().then(setAiSharing);
                  else void setAiConsent(false).then(() => setAiSharing(false));
                }}
              />
            }
          />
          <SettingRow
            icon="time-outline"
            label={t('Conversation history')}
            onPress={() => router.push('/(app)/history')}
          />
          <SettingRow
            icon="shield-checkmark-outline"
            label={t('Privacy')}
            onPress={() => router.push('/legal/privacy')}
          />
          <SettingRow
            icon="document-text-outline"
            label={t('Terms')}
            onPress={() => router.push('/legal/terms')}
          />
          {user && !guest ? (
            <SettingRow
              icon="log-out-outline"
              label={t('Sign out')}
              onPress={async () => {
                await signOut();
                setAiSharing(false);
                Alert.alert(t('Signed out'), t('Your device session has been cleared.'));
              }}
            />
          ) : null}
        </View>

        {user ? (
          <>
            <VoxaButton
              title={deletingAccount ? t('Deleting account…') : t('Delete account')}
              variant="plain"
              loading={deletingAccount}
              accessibilityLabel={t('Permanently delete Voxa account')}
              onPress={confirmDeleteAccount}
              textStyle={styles.deleteText}
              containerStyle={styles.deleteButton}
            />
            <VoxaText variant="caption" style={styles.deleteDetail}>{t('Permanently removes your Voxa account, synced history, and on-device practice data.')}</VoxaText>
          </>
        ) : null}

        <ChoiceSheet
          visible={sheet === 'language'}
          title={t('Language')}
          choices={AVAILABLE_LANGUAGES.map(({ hint, id, label }) => ({ id, label: t(label), hint: t(hint) }))}
          value={practiceLanguage}
          onSelect={(next) => void selectLanguage(next)}
          onClose={() => setSheet(null)}
        />
        <InterfaceLanguageSheet visible={sheet === 'app'} onClose={() => setSheet(null)} />
        <ChoiceSheet
          visible={sheet === 'level'}
          title={t('Level')}
          choices={LEVEL_CHOICES}
          value={practiceLevel}
          onSelect={(next) => {
            setPracticeLevelState(next);
            void setPreferredLevel(practiceLanguage, next);
          }}
          onClose={() => setSheet(null)}
        />

        <BetaDisclaimer />

        {isDiagnosticsEnabled() ? (
          <Pressable onPress={() => router.push('/(app)/debug-health')} style={styles.debugHit}>
            <VoxaText variant="caption">{t('Diagnostics')}</VoxaText>
          </Pressable>
        ) : null}
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.selected,
  },
  initials: {
    color: palette.onSelected,
  },
  identityCopy: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontWeight: '700',
  },
  guest: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  rows: {
    marginTop: spacing.md,
  },
  deleteButton: {
    marginTop: spacing.lg,
  },
  deleteText: {
    color: palette.danger,
  },
  deleteDetail: {
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  debugHit: {
    minHeight: 48,
    justifyContent: 'center',
  },
});
