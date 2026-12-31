import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LanguagePathPicker } from '@/components/practice/LanguagePathPicker';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { LaunchLanguage } from '@/constants/scenarios';
import { palette, radii, spacing, TRANSPARENT_HEADER_HEIGHT } from '@/constants/theme';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { trackEvent } from '@/lib/analytics/track';
import { useAuth } from '@/lib/auth/AuthContext';
import { getCorrectionMasteryData } from '@/lib/db/conversations';
import { DEFAULT_LAUNCH_LANGUAGE, launchLanguageLabel } from '@/lib/learningPath/display';
import { PhraseActions } from '@/components/practice/PhraseActions';
import { trackFor } from '@/lib/languages/available';
import { chosenDialect, useCoachingPreferences } from '@/lib/preferences/coaching';
import { getPreferredLanguage, setPreferredLanguage } from '@/lib/preferences/storage';
import {
  buildCorrectionMastery,
  type CorrectionMasteryPattern,
  type CorrectionMasteryStatus,
  type CorrectionMasterySummary,
} from '@/lib/progress/correctionMastery';
import { toApiLearningPath, fromApiLearningPath } from '@/lib/realtime/learningPath';
import { supabase } from '@/lib/supabase/client';
import { dateLocale, t, tn } from '@/lib/i18n/core';

function statusLabel(status: CorrectionMasteryStatus): string {
  switch (status) {
    case 'recurring':
      return t('Needs another rep');
    case 'improving':
      return t('Improving');
    case 'mastered':
      return t('Mastered for now');
    case 'new':
    default:
      return t('New correction');
  }
}

function formatSeen(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(dateLocale(), {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function CorrectionMasteryScreen() {
  const insets = useSafeAreaInsets();
  const { user, initialized } = useAuth();
  const [language, setLanguage] = useState<LaunchLanguage>(DEFAULT_LAUNCH_LANGUAGE);
  const [mastery, setMastery] = useState<CorrectionMasterySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadForLanguage = useCallback(
    async (selectedLanguage: LaunchLanguage) => {
      if (!user?.id) {
        setMastery(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const data = await getCorrectionMasteryData(
          supabase,
          user.id,
          toApiLearningPath(selectedLanguage),
          30,
        );
        setMastery(buildCorrectionMastery(data));
      } catch (e) {
        setError(e instanceof Error ? e.message : t('Could not load correction mastery.'));
      } finally {
        setLoading(false);
      }
    },
    [user?.id],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;

      void (async () => {
        const storedLanguage = (await getPreferredLanguage()) ?? DEFAULT_LAUNCH_LANGUAGE;
        if (!active) return;
        setLanguage(storedLanguage);
        await loadForLanguage(storedLanguage);
      })();

      return () => {
        active = false;
      };
    }, [loadForLanguage]),
  );

  const onLanguageChange = useCallback(
    async (nextLanguage: LaunchLanguage) => {
      setLanguage(nextLanguage);
      await setPreferredLanguage(nextLanguage);
      trackEvent('correction_mastery_path_changed', { language: nextLanguage });
      await loadForLanguage(nextLanguage);
    },
    [loadForLanguage],
  );

  const practicePattern = useCallback((pattern: CorrectionMasteryPattern) => {
    trackEvent('correction_mastery_practice', {
      status: pattern.status,
      session_count: pattern.sessionCount,
      scenario_id: pattern.scenarioId,
      learning_path: pattern.learningPath,
    });

    openScenarioPractice(
      pattern.scenarioId,
      fromApiLearningPath(pattern.learningPath),
      {
        focus: pattern.focus,
        mission: pattern.mission,
      },
    );
  }, []);

  if (!initialized) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <ActivityIndicator color={palette.accent} />
        </View>
      </GradientBackground>
    );
  }

  if (!user) {
    return (
      <GradientBackground>
        <View style={[styles.center, { paddingHorizontal: spacing.lg }]}>
          <VoxaText variant="title">{t('Sign in to build mastery.')}</VoxaText>
          <VoxaText variant="muted" style={styles.centerCopy}>{t('Correction Mastery compares your saved coaching notes across sessions, so it needs synced practice history.')}</VoxaText>
          <VoxaButton
            title={t('Go to profile')}
            onPress={() => router.replace('/(app)/(tabs)/profile')}
          />
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + TRANSPARENT_HEADER_HEIGHT, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <VoxaText variant="caption" style={styles.overline}>{t('Correction mastery')}</VoxaText>
        <VoxaText variant="hero">{t('Things you’re mastering.')}</VoxaText>
        <VoxaText variant="body" style={styles.intro}>{t('Voxa separates one-off corrections from patterns, then watches whether those patterns keep coming back.')}</VoxaText>

        <View style={styles.pathHeader}>
          <VoxaText variant="lead" style={styles.sectionTitle}>{t('Practice path')}</VoxaText>
          <VoxaText variant="caption">{launchLanguageLabel(language)}</VoxaText>
        </View>
        <LanguagePathPicker
          value={language}
          onChange={(next) => void onLanguageChange(next)}
        />

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={palette.accent} />
            <VoxaText variant="muted">{t('Reading your correction history…')}</VoxaText>
          </View>
        ) : null}

        {error ? (
          <GlassPanel style={styles.errorCard}>
            <VoxaText variant="body">{error}</VoxaText>
            <VoxaButton
              title={t('Retry')}
              onPress={() => void loadForLanguage(language)}
              containerStyle={styles.retry}
            />
          </GlassPanel>
        ) : null}

        {!loading && !error && mastery ? (
          <>
            <GlassPanel style={styles.summaryCard}>
              <VoxaText variant="caption" style={styles.summaryOverline}>{t('Your correction pattern')}</VoxaText>
              <VoxaText variant="title">{mastery.headline}</VoxaText>
              <VoxaText variant="body" style={styles.summaryCopy}>
                {mastery.summary}
              </VoxaText>

              <View style={styles.metrics}>
                <Metric label={t('Needs reps')} value={mastery.recurringCount} />
                <Metric label={t('Improving')} value={mastery.improvingCount} />
                <Metric label={t('Mastered')} value={mastery.masteredCount} />
              </View>
            </GlassPanel>

            {mastery.patterns.length === 0 ? (
              <GlassPanel style={styles.emptyCard}>
                <VoxaText variant="lead" style={styles.cardTitle}>{t('Nothing to track yet')}</VoxaText>
                <VoxaText variant="muted">{t('Finish coached sessions and save a few corrections. Voxa will start separating one-off notes from recurring patterns automatically.')}</VoxaText>
              </GlassPanel>
            ) : (
              <>
                <MasterySection
                  title={t('Needs another rep')}
                  subtitle={t('Corrections that have resurfaced across more than one session.')}
                  patterns={mastery.patterns.filter((pattern) => pattern.status === 'recurring')}
                  onPractice={practicePattern}
                />
                <MasterySection
                  title={t('New corrections')}
                  subtitle={t('Seen once so far. Voxa is watching before calling these patterns.')}
                  patterns={mastery.patterns.filter((pattern) => pattern.status === 'new')}
                  onPractice={practicePattern}
                />
                <MasterySection
                  title={t('Improving')}
                  subtitle={t('Recurring before, but absent from at least two later completed sessions.')}
                  patterns={mastery.patterns.filter((pattern) => pattern.status === 'improving')}
                  onPractice={practicePattern}
                />
                <MasterySection
                  title={t('Mastered for now')}
                  subtitle={t('Previously recurring, then absent from at least four later completed sessions.')}
                  patterns={mastery.patterns.filter((pattern) => pattern.status === 'mastered')}
                  onPractice={practicePattern}
                />
              </>
            )}
          </>
        ) : null}

        <GlassPanel style={styles.methodCard}>
          <VoxaText variant="caption" style={styles.summaryOverline}>{t('How Voxa decides')}</VoxaText>
          <VoxaText variant="muted">{t('Similar correction phrases are grouped conservatively. “Mastered” means a recurring correction has stopped appearing across several later completed sessions—not that the skill can never slip again.')}</VoxaText>
        </GlassPanel>

        <BetaDisclaimer compact />
      </ScrollView>
    </GradientBackground>
  );
}

function MasterySection({
  title,
  subtitle,
  patterns,
  onPractice,
}: {
  title: string;
  subtitle: string;
  patterns: CorrectionMasteryPattern[];
  onPractice: (pattern: CorrectionMasteryPattern) => void;
}) {
  if (patterns.length === 0) return null;

  return (
    <View style={styles.section}>
      <VoxaText variant="lead" style={styles.sectionTitle}>
        {title}
      </VoxaText>
      <VoxaText variant="muted" style={styles.sectionSubtitle}>
        {subtitle}
      </VoxaText>

      <View style={styles.patternList}>
        {patterns.map((pattern) => (
          <PatternCard key={pattern.id} pattern={pattern} onPractice={onPractice} />
        ))}
      </View>
    </View>
  );
}

function PatternCard({
  pattern,
  onPractice,
}: {
  pattern: CorrectionMasteryPattern;
  onPractice: (pattern: CorrectionMasteryPattern) => void;
}) {
  const preferences = useCoachingPreferences();
  const language = fromApiLearningPath(pattern.learningPath);
  const track = trackFor(language);
  const dialect = chosenDialect(preferences, language);
  const { speechLocale: locale } = track.dialects.find(({ id }) => id === dialect) ?? track;
  return (
    <GlassPanel style={styles.patternCard}>
      <View style={styles.patternTop}>
        <View style={styles.patternCopy}>
          <VoxaText variant="caption" style={styles.statusLabel}>
            {statusLabel(pattern.status)}
          </VoxaText>
          <VoxaText variant="lead" style={styles.targetPhrase}>
            {pattern.targetPhrase}
          </VoxaText>
        </View>
        <View style={styles.sessionPill}>
          <VoxaText variant="caption" style={styles.sessionPillText}>
            {tn(pattern.sessionCount, '{count} session', '{count} sessions')}
          </VoxaText>
        </View>
      </View>

      {pattern.originalPhrase ? (
        <View style={styles.beforeAfter}>
          <VoxaText variant="caption" style={styles.beforeLabel}>{t('Before')}</VoxaText>
          <VoxaText variant="muted" style={styles.originalPhrase}>
            {pattern.originalPhrase}
          </VoxaText>
        </View>
      ) : null}

      {pattern.explanation ? (
        <VoxaText variant="body" style={styles.explanation}>
          {pattern.explanation}
        </VoxaText>
      ) : null}

      <View style={styles.evidenceBox}>
        <VoxaText variant="caption" style={styles.evidenceLabel}>{t('Why this status')}</VoxaText>
        <VoxaText variant="muted">{pattern.evidence}</VoxaText>
      </View>

      <View style={styles.metaRow}>
        <VoxaText variant="caption">{t(pattern.scenarioTitle)}</VoxaText>
        <VoxaText variant="caption">{t('Last seen {seen}', { seen: formatSeen(pattern.lastSeenAt) })}</VoxaText>
      </View>

      <PhraseActions
        correction={{
          original: pattern.originalPhrase ?? '',
          improved: pattern.targetPhrase,
          explanation: pattern.explanation ?? '',
        }}
        tools={{ path: pattern.learningPath, locale, pauseSeconds: preferences.listenPause }}
      />

      <VoxaButton
        title={pattern.status === 'mastered' ? t('Reinforce this') : t('Practice this')}
        variant={pattern.status === 'mastered' ? 'ghost' : 'primary'}
        onPress={() => onPractice(pattern)}
        containerStyle={styles.practiceButton}
      />
    </GlassPanel>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.metric}>
      <VoxaText variant="title" style={styles.metricValue}>
        {value}
      </VoxaText>
      <VoxaText variant="caption">{label}</VoxaText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  centerCopy: {
    textAlign: 'center',
    maxWidth: 330,
  },
  overline: {
    color: palette.accent,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  intro: {
    marginTop: spacing.sm,
    maxWidth: 350,
  },
  pathHeader: {
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: spacing.md,
  },
  sectionTitle: {
    color: palette.textPrimary,
    fontWeight: '700',
  },
  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
  },
  errorCard: {
    marginTop: spacing.lg,
  },
  retry: {
    marginTop: spacing.md,
  },
  summaryCard: {
    marginTop: spacing.xl,
    borderRadius: radii.xl,
  },
  summaryOverline: {
    color: palette.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    marginBottom: spacing.xs,
  },
  summaryCopy: {
    marginTop: spacing.sm,
  },
  metrics: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  metric: {
    flex: 1,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    backgroundColor: palette.fill,
  },
  metricValue: {
    color: palette.textPrimary,
  },
  emptyCard: {
    marginTop: spacing.xl,
  },
  cardTitle: {
    color: palette.textPrimary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  section: {
    marginTop: spacing.xxl,
  },
  sectionSubtitle: {
    marginTop: 3,
  },
  patternList: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  patternCard: {
    borderRadius: radii.lg,
  },
  patternTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  patternCopy: {
    flex: 1,
  },
  statusLabel: {
    color: palette.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    fontWeight: '700',
    marginBottom: 3,
  },
  targetPhrase: {
    color: palette.textPrimary,
    fontWeight: '700',
  },
  sessionPill: {
    borderRadius: radii.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    backgroundColor: palette.fill,
  },
  sessionPillText: {
    fontWeight: '700',
  },
  beforeAfter: {
    marginTop: spacing.md,
    gap: 2,
  },
  beforeLabel: {
    color: palette.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  originalPhrase: {
    textDecorationLine: 'line-through',
  },
  explanation: {
    marginTop: spacing.md,
  },
  evidenceBox: {
    marginTop: spacing.md,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: palette.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    gap: 3,
  },
  evidenceLabel: {
    color: palette.accent,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  metaRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  practiceButton: {
    marginTop: spacing.md,
  },
  methodCard: {
    marginTop: spacing.xxl,
    borderRadius: radii.lg,
  },
});
