import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HearButton } from '@/components/practice/HearButton';
import { PhraseActions, type PhraseTools } from '@/components/practice/PhraseActions';
import { useAiConsent } from '@/components/practice/useAiConsent';
import { BackButton } from '@/components/ui/BackButton';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { getTrack } from '@/constants/languages';
import { findLesson } from '@/constants/lessonPaths';
import { palette, radii, spacing } from '@/constants/theme';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { trackEvent } from '@/lib/analytics/track';
import { useAuth } from '@/lib/auth/AuthContext';
import { DEFAULT_LAUNCH_LANGUAGE } from '@/lib/learningPath/display';
import { markLessonCompleted } from '@/lib/lessons/progress';
import { syncLessons } from '@/lib/lessons/sync';
import type { LessonMode, LessonNode } from '@/lib/lessons/types';
import { useCoachingPreferences } from '@/lib/preferences/coaching';
import { toApiLearningPath } from '@/lib/realtime/learningPath';
import { supabase } from '@/lib/supabase/client';
import { usePhrasePlayback, type PhrasePlayback } from '@/lib/tts/usePhrasePlayback';
import { directionStyle } from '@/lib/text/direction';
import { hasTranslation, t, translate, type InterfaceLanguage } from '@/lib/i18n/core';
import { stripVowelMarks } from '@/supabase/functions/_shared/textKeys';

export default function LessonDetailScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const accessToken = session?.access_token;
  const [mode, setMode] = useState<LessonMode>('lecture');
  const coaching = useCoachingPreferences();
  const found = useMemo(() => (lessonId ? findLesson(lessonId) : undefined), [lessonId]);
  const lesson = found?.lesson;
  const language = found?.language ?? DEFAULT_LAUNCH_LANGUAGE;
  const track = getTrack(language);
  const { requestAiConsent, consentScreen } = useAiConsent();
  const playback = usePhrasePlayback({
    accessToken,
    learningPath: toApiLearningPath(language),
    scenarioId: lesson?.scenarioId ?? '',
    requestAiConsent,
  });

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

  // Lessons are written in English, French and Arabic. Anything else is explained in English.
  const explain = (text: string) =>
    translate(hasTranslation(coaching.coachingLanguage as InterfaceLanguage, text) ? (coaching.coachingLanguage as InterfaceLanguage) : 'en', text);
  const tools: PhraseTools = { path: toApiLearningPath(language), locale: track?.speechLocale ?? null, pauseSeconds: coaching.listenPause };
  // New readers need the short vowels. Later they are a choice, as in most Arabic text.
  const showMarks = coaching.vowelMarks || found?.level === 'beginner';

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
        <VoxaText variant="hero">{t(lesson.title)}</VoxaText>
        <VoxaText variant="body">{t(lesson.subtitle)}</VoxaText>

        <View style={styles.tabs}>
          <ModeTab label={t('Learn')} active={mode === 'lecture'} onPress={() => setMode('lecture')} />
          <ModeTab label={t('Practice')} active={mode === 'practice'} onPress={() => setMode('practice')} />
        </View>

        {mode === 'lecture' ? (
          <View style={styles.section}>
            {lesson.lecture.map((note) => (
              <GlassPanel key={note.id} style={styles.phrase}>
                <VoxaText variant="body" style={styles.phraseText}>
                  {explain(note.text)}
                </VoxaText>
                {lesson.phrases ? null : <HearButton text={note.text} playback={playback} />}
              </GlassPanel>
            ))}
            {lesson.phrases ? <VoxaText variant="title" style={styles.heading}>{t('Phrases to use')}</VoxaText> : null}
            {lesson.phrases?.map((phrase) => (
              <LessonPhraseCard
                key={phrase.text}
                text={showMarks ? phrase.text : stripVowelMarks(phrase.text)}
                roman={coaching.romanization ? phrase.roman : undefined}
                means={track?.code === coaching.coachingLanguage ? undefined : explain(phrase.means)}
                playback={playback}
                tools={tools}
              />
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

type LessonPhraseProps = Omit<NonNullable<LessonNode['phrases']>[number], 'means'> & {
  means?: string;
  playback: PhrasePlayback;
  tools: PhraseTools;
};

function LessonPhraseCard({ means, playback, roman, text, tools }: LessonPhraseProps) {
  return (
    <GlassPanel tone="lavender" style={styles.phrase}>
      <VoxaText variant="lead" style={[styles.target, directionStyle(text, true)]}>
        {text}
      </VoxaText>
      {roman ? <VoxaText variant="body">{roman}</VoxaText> : null}
      {means ? <VoxaText variant="caption">{means}</VoxaText> : null}
      <HearButton text={text} playback={playback} />
      <PhraseActions kind="phrase" correction={{ original: '', improved: text, explanation: '', meaning: means }} tools={tools} />
    </GlassPanel>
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
  heading: {
    marginTop: spacing.md,
  },
  target: {
    color: palette.onSelected,
    fontWeight: '700',
  },
  phraseText: {
    color: palette.textPrimary,
  },
});
