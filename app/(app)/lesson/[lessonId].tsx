import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HearButton } from '@/components/practice/HearButton';
import { useAiConsent } from '@/components/practice/useAiConsent';
import { BackButton } from '@/components/ui/BackButton';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { getLessonById } from '@/constants/lessonPaths';
import type { LaunchLanguage } from '@/constants/scenarios';
import { palette, radii, spacing } from '@/constants/theme';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { trackEvent } from '@/lib/analytics/track';
import { useAuth } from '@/lib/auth/AuthContext';
import { DEFAULT_LAUNCH_LANGUAGE } from '@/lib/learningPath/display';
import { markLessonCompleted } from '@/lib/lessons/progress';
import { syncLessons } from '@/lib/lessons/sync';
import type { LessonMode } from '@/lib/lessons/types';
import { getPreferredLanguage } from '@/lib/preferences/storage';
import { toApiLearningPath } from '@/lib/realtime/learningPath';
import { supabase } from '@/lib/supabase/client';
import { usePhrasePlayback } from '@/lib/tts/usePhrasePlayback';
import { t } from '@/lib/i18n/core';

export default function LessonDetailScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const accessToken = session?.access_token;
  const [mode, setMode] = useState<LessonMode>('lecture');
  const [language, setLanguage] = useState<LaunchLanguage>(DEFAULT_LAUNCH_LANGUAGE);

  const lesson = useMemo(() => (lessonId ? getLessonById(lessonId) : undefined), [lessonId]);
  const { requestAiConsent, consentScreen } = useAiConsent();
  const playback = usePhrasePlayback({
    accessToken,
    learningPath: toApiLearningPath(language),
    scenarioId: lesson?.scenarioId ?? '',
    requestAiConsent,
  });

  useEffect(() => {
    void getPreferredLanguage().then((stored) => {
      if (stored) setLanguage(stored);
    });
  }, []);

  if (!lesson) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <VoxaText variant="title">{t('Lesson not found')}</VoxaText>
          <VoxaButton title={t('Go back')} onPress={() => router.back()} />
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
          { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <BackButton />
        <VoxaText variant="caption" style={styles.overline}>{t('Lesson {order}', { order: lesson.order })}</VoxaText>
        <VoxaText variant="hero">{lesson.title}</VoxaText>
        <VoxaText variant="body">{lesson.subtitle}</VoxaText>

        <View style={styles.tabs}>
          <ModeTab label={t('Learn')} active={mode === 'lecture'} onPress={() => setMode('lecture')} />
          <ModeTab label={t('Practice')} active={mode === 'practice'} onPress={() => setMode('practice')} />
        </View>

        {mode === 'lecture' ? (
          <View style={styles.section}>
            {lesson.lecture.map((phrase) => (
              <GlassPanel key={phrase.id} style={styles.phrase}>
                <VoxaText variant="body" style={styles.phraseText}>
                  {phrase.text}
                </VoxaText>
                <HearButton text={phrase.text} playback={playback} />
              </GlassPanel>
            ))}
            {playback.error ? <VoxaText variant="muted">{playback.error}</VoxaText> : null}
            <VoxaButton title={t('Go to practice')} onPress={() => setMode('practice')} />
          </View>
        ) : (
          <View style={styles.section}>
            <VoxaText variant="body">{t('Use these phrases in a conversation. Finishing the session completes this lesson.')}</VoxaText>
            <VoxaButton
              title={t('Start practice')}
              onPress={() => openScenarioPractice(lesson.scenarioId, language, { lessonId: lesson.id })}
            />
            <VoxaButton
              title={t('Mark lesson complete')}
              variant="ghost"
              onPress={async () => {
                await markLessonCompleted(lesson.id);
                if (session) void syncLessons(supabase, session.user.id);
                trackEvent('guided_lesson_completed', { lesson_id: lesson.id, source: 'manual' });
                router.back();
              }}
            />
          </View>
        )}
      </ScrollView>
    </GradientBackground>
  );
}

function ModeTab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.tab, active && styles.tabActive]}>
      <VoxaText variant="body" style={active ? styles.tabTextActive : undefined}>
        {label}
      </VoxaText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  center: {
    flex: 1,
    padding: spacing.xl,
    justifyContent: 'center',
    gap: spacing.md,
  },
  overline: {
    color: palette.accent,
    fontWeight: '700',
  },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: palette.controlLine,
  },
  tabActive: {
    borderColor: palette.selected,
    backgroundColor: palette.selected,
  },
  tabTextActive: {
    color: palette.onSelected,
    fontWeight: '700',
  },
  section: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  phrase: {
    gap: spacing.xs,
  },
  phraseText: {
    color: palette.textPrimary,
  },
});
