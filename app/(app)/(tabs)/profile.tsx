import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PracticeLevelPicker } from '@/components/practice/PracticeLevelPicker';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { type LaunchLanguage } from '@/constants/scenarios';
import { palette, spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth/AuthContext';
import { deleteCurrentAccount } from '@/lib/auth/deleteAccount';
import { isDiagnosticsEnabled } from '@/lib/diagnostics/buildFlags';
import { DEFAULT_LAUNCH_LANGUAGE, launchLanguageLabel } from '@/lib/learningPath/display';
import {
  getPreferredLanguage,
  getPreferredLevel,
  setPreferredLevel,
} from '@/lib/preferences/storage';
import {
  getComebackNudgesEnabled,
  setComebackNudgesEnabled,
} from '@/lib/practice/comeback';
import {
  cancelAllPracticeReminders,
  requestNotificationPermissionIfNeeded,
  syncPracticeReminders,
} from '@/lib/retention/reminders';
import { getReminderPrefs, setReminderPrefs } from '@/lib/retention/storage';
import { classifyEngagement } from '@/lib/retention/engagement';
import { getFirstOpenDay } from '@/lib/retention/storage';
import { practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import type { UserLevel } from '@/lib/realtime/types';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut, initialized } = useAuth();
  const [practiceLanguage, setPracticeLanguage] = useState<LaunchLanguage>(DEFAULT_LAUNCH_LANGUAGE);
  const [practiceLevel, setPracticeLevelState] = useState<UserLevel>('intermediate');
  const [coachNudgesEnabled, setCoachNudgesEnabledState] = useState(true);
  const [pushRemindersEnabled, setPushRemindersEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(18);
  const [reminderMinute, setReminderMinute] = useState(30);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const confirmDeleteAccount = useCallback(() => {
    if (!user || deletingAccount) return;

    Alert.alert(
      'Delete Voxa account?',
      'This permanently deletes your Voxa account, synced practice history, and progress, and clears practice data on this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: () => {
            setDeletingAccount(true);
            void deleteCurrentAccount()
              .then(() => {
                Alert.alert('Account deleted', 'Your Voxa account has been permanently deleted.');
              })
              .catch((error: unknown) => {
                const message = error instanceof Error ? error.message : 'Please try again.';
                Alert.alert('Could not delete account', message);
              })
              .finally(() => setDeletingAccount(false));
          },
        },
      ],
    );
  }, [deletingAccount, user]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const language = (await getPreferredLanguage()) ?? DEFAULT_LAUNCH_LANGUAGE;
        const [level, nudgesEnabled, reminderPrefs] = await Promise.all([
          getPreferredLevel(language),
          getComebackNudgesEnabled(),
          getReminderPrefs(),
        ]);
        if (!active) return;
        setPracticeLanguage(language);
        setPracticeLevelState(level);
        setCoachNudgesEnabledState(nudgesEnabled);
        setPushRemindersEnabled(reminderPrefs.pushOptIn);
        setReminderHour(reminderPrefs.hour);
        setReminderMinute(reminderPrefs.minute);
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  if (!initialized) {
    return (
      <GradientBackground>
        <View style={[styles.container, styles.centered, { paddingTop: insets.top + spacing.xl }]}>
          <ActivityIndicator />
          <VoxaText variant="muted">Loading account…</VoxaText>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}>
        <VoxaText variant="hero">Profile</VoxaText>

        <GlassPanel style={styles.accountCard}>
          <VoxaText variant="caption" style={styles.cardLabel}>
            Account
          </VoxaText>
          <VoxaText variant="body">
            {user
              ? `Signed in as ${user.email ?? user.id}`
              : 'Practicing locally. Sign in whenever you want progress and history to follow you across devices.'}
          </VoxaText>

          {!user ? (
            <VoxaButton title="Sign in" onPress={() => router.push('/(auth)/sign-in')} containerStyle={styles.cta} />
          ) : (
            <>
              <VoxaButton
                variant="ghost"
                title="Sign out"
                containerStyle={styles.cta}
                onPress={async () => {
                  await signOut();
                  Alert.alert('Signed out', 'Your device session has been cleared.');
                }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Permanently delete Voxa account"
                disabled={deletingAccount}
                onPress={confirmDeleteAccount}
                style={({ pressed }) => [styles.deleteButton, pressed && styles.linkPressed]}>
                {deletingAccount ? (
                  <ActivityIndicator />
                ) : (
                  <VoxaText variant="body" style={styles.deleteText}>
                    Delete account
                  </VoxaText>
                )}
              </Pressable>
              <VoxaText variant="caption" style={styles.deleteDetail}>
                Permanently removes your Voxa account, synced history, and on-device practice data.
              </VoxaText>
            </>
          )}
        </GlassPanel>

        <VoxaText variant="lead" style={styles.section}>
          Practice difficulty
        </VoxaText>
        <GlassPanel style={styles.practiceCard}>
          <View style={styles.practiceHeader}>
            <View style={styles.practiceCopy}>
              <VoxaText variant="caption" style={styles.cardLabel}>
                {launchLanguageLabel(practiceLanguage)}
              </VoxaText>
              <VoxaText variant="lead">{practiceLevelLabel(practiceLevel)}</VoxaText>
            </View>
          </View>
          <PracticeLevelPicker
            value={practiceLevel}
            onChange={(nextLevel) => {
              setPracticeLevelState(nextLevel);
              void setPreferredLevel(practiceLanguage, nextLevel);
            }}
            showDescriptions
          />
        </GlassPanel>

        <VoxaText variant="lead" style={styles.section}>
          Reminders
        </VoxaText>
        <GlassPanel style={styles.nudgeCard}>
          <View style={styles.nudgeRow}>
            <View style={styles.nudgeCopy}>
              <VoxaText variant="body" style={styles.link}>
                In-app coaching nudges
              </VoxaText>
              <VoxaText variant="caption">
                One contextual card on Home for streak risk, weekly plan progress, or an easy comeback.
              </VoxaText>
            </View>
            <Switch
              value={coachNudgesEnabled}
              onValueChange={(enabled) => {
                setCoachNudgesEnabledState(enabled);
                void setComebackNudgesEnabled(enabled);
              }}
            />
          </View>
          <View style={[styles.nudgeRow, styles.reminderRow]}>
            <View style={styles.nudgeCopy}>
              <VoxaText variant="body" style={styles.link}>
                Practice push reminders
              </VoxaText>
              <VoxaText variant="caption">
                Opt-in only. Quiet hours 10pm–8am. Frequency eases off if ignored.
              </VoxaText>
            </View>
            <Switch
              value={pushRemindersEnabled}
              onValueChange={(enabled) => {
                setPushRemindersEnabled(enabled);
                void (async () => {
                  if (enabled) {
                    const granted = await requestNotificationPermissionIfNeeded();
                    if (!granted) {
                      setPushRemindersEnabled(false);
                      Alert.alert(
                        'Notifications off',
                        'Enable notifications in system settings to receive practice reminders.',
                      );
                      return;
                    }
                  } else {
                    await cancelAllPracticeReminders();
                  }
                  await setReminderPrefs({ pushOptIn: enabled });
                  const engagement = classifyEngagement({
                    completedSessionCount: 0,
                    streak: 0,
                    firstAppOpenDay: await getFirstOpenDay(),
                  });
                  if (enabled) await syncPracticeReminders(engagement);
                })();
              }}
            />
          </View>
          <View style={styles.reminderTimes}>
            {[
              { label: 'Morning', hour: 8, minute: 30 },
              { label: 'Midday', hour: 12, minute: 30 },
              { label: 'Evening', hour: 18, minute: 30 },
            ].map((slot) => (
              <Pressable
                key={slot.label}
                accessibilityRole="button"
                disabled={!pushRemindersEnabled}
                onPress={() => {
                  setReminderHour(slot.hour);
                  setReminderMinute(slot.minute);
                  void (async () => {
                    await setReminderPrefs({ hour: slot.hour, minute: slot.minute });
                    const engagement = classifyEngagement({
                      completedSessionCount: 0,
                      streak: 0,
                      firstAppOpenDay: await getFirstOpenDay(),
                    });
                    if (pushRemindersEnabled) await syncPracticeReminders(engagement);
                  })();
                }}
                style={[
                  styles.timeChip,
                  reminderHour === slot.hour && reminderMinute === slot.minute && styles.timeChipActive,
                  !pushRemindersEnabled && styles.timeChipDisabled,
                ]}>
                <VoxaText variant="caption">{slot.label}</VoxaText>
              </Pressable>
            ))}
          </View>
        </GlassPanel>

        <VoxaText variant="lead" style={styles.section}>
          Practice & data
        </VoxaText>
        <View style={styles.links}>
          <ProfileLink
            label="Conversation history"
            detail="Review recent sessions and summaries"
            onPress={() => router.push('/(app)/history')}
          />
        </View>

        <VoxaText variant="lead" style={styles.section}>
          Voxa Plus
        </VoxaText>
        <View style={styles.links}>
          <ProfileLink
            label="Voxa Plus"
            detail="See Plus details. Free practice stays available."
            onPress={() => router.push('/(app)/plus')}
          />
        </View>

        <VoxaText variant="lead" style={styles.section}>
          Legal
        </VoxaText>
        <View style={styles.links}>
          <ProfileLink label="Privacy" onPress={() => router.push('/legal/privacy')} />
          <ProfileLink label="Terms" onPress={() => router.push('/legal/terms')} />
        </View>

        <BetaDisclaimer />

        {__DEV__ ? (
          <Pressable onPress={() => router.push('/(app)/retention-preview')} style={styles.debugHit}>
            <VoxaText variant="caption" style={styles.debug}>
              Adaptive home preview
            </VoxaText>
          </Pressable>
        ) : null}

        {isDiagnosticsEnabled() ? (
          <Pressable onPress={() => router.push('/(app)/debug-health')} style={styles.debugHit}>
            <VoxaText variant="caption" style={styles.debug}>
              Diagnostics
            </VoxaText>
          </Pressable>
        ) : null}
      </ScrollView>
    </GradientBackground>
  );
}

function ProfileLink({
  label,
  detail,
  onPress,
}: {
  label: string;
  detail?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.linkRow, pressed && styles.linkPressed]}>
      <View style={styles.linkCopy}>
        <VoxaText variant="body" style={styles.link}>
          {label}
        </VoxaText>
        {detail ? <VoxaText variant="caption">{detail}</VoxaText> : null}
      </View>
      <VoxaText variant="body" style={styles.chevron}>
        ›
      </VoxaText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  overline: {
    color: palette.cyan,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  intro: {
    marginTop: spacing.sm,
  },
  accountCard: {
    marginTop: spacing.xl,
  },
  cardLabel: {
    color: palette.cyan,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  practiceCard: {
    gap: spacing.md,
  },
  nudgeCard: {
    gap: spacing.md,
  },
  nudgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  nudgeCopy: {
    flex: 1,
    gap: 3,
  },
  reminderRow: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.frost,
  },
  reminderTimes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  timeChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.frostStrong,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  timeChipActive: {
    backgroundColor: palette.deepIndigo,
  },
  timeChipDisabled: {
    opacity: 0.45,
  },
  practiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  practiceCopy: {
    flex: 1,
  },
  section: {
    color: palette.textPrimary,
    fontWeight: '700',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  links: {
    gap: spacing.sm,
  },
  linkRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.frost,
  },
  linkPressed: {
    opacity: 0.7,
  },
  linkCopy: {
    flex: 1,
    gap: 2,
  },
  link: {
    color: palette.textPrimary,
    fontWeight: '600',
  },
  chevron: {
    color: palette.cyan,
    fontSize: 24,
  },
  cta: {
    marginTop: spacing.md,
  },
  deleteButton: {
    minHeight: 48,
    marginTop: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    color: '#ff6b6b',
    fontWeight: '700',
  },
  deleteDetail: {
    textAlign: 'center',
    opacity: 0.72,
  },
  debugHit: {
    marginTop: 'auto',
    paddingVertical: spacing.md,
  },
  debug: {
    opacity: 0.55,
  },
});
