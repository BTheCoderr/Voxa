import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
import type { LessonMode } from '@/lib/lessons/types';
import { getPreferredLanguage } from '@/lib/preferences/storage';
import { toApiLearningPath } from '@/lib/realtime/learningPath';
import { fetchTtsAudio, getTtsUserErrorMessage, playBase64Audio } from '@/lib/tts/elevenLabsTts';
import { useTtsAvailability } from '@/lib/tts/useTtsAvailability';

export default function LessonDetailScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const accessToken = session?.access_token;
  const [mode, setMode] = useState<LessonMode>('lecture');
  const [language, setLanguage] = useState<LaunchLanguage>(DEFAULT_LAUNCH_LANGUAGE);
  const [ttsBusyId, setTtsBusyId] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const ttsAvailable = useTtsAvailability(accessToken);

  const lesson = useMemo(() => (lessonId ? getLessonById(lessonId) : undefined), [lessonId]);

  useEffect(() => {
    void getPreferredLanguage().then((stored) => {
      if (stored) setLanguage(stored);
    });
  }, []);

  const playPhrase = useCallback(
    async (phraseId: string, text: string) => {
      if (!lesson || !accessToken) return;
      setTtsBusyId(phraseId);
      setTtsError(null);
      try {
        const audio = await fetchTtsAudio(
          { text, scenarioId: lesson.scenarioId, learningPath: toApiLearningPath(language) },
          accessToken,
        );
        await playBase64Audio(audio.audioBase64, audio.contentType);
      } catch (e) {
        setTtsError(getTtsUserErrorMessage(e));
      } finally {
        setTtsBusyId(null);
      }
    },
    [accessToken, language, lesson],
  );

  if (!lesson) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <VoxaText variant="title">Lesson not found</VoxaText>
          <VoxaButton title="Go back" onPress={() => router.back()} />
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <BackButton />
        <VoxaText variant="caption" style={styles.overline}>
          Lesson {lesson.order}
        </VoxaText>
        <VoxaText variant="hero">{lesson.title}</VoxaText>
        <VoxaText variant="body">{lesson.subtitle}</VoxaText>

        <View style={styles.tabs}>
          <ModeTab label="Learn" active={mode === 'lecture'} onPress={() => setMode('lecture')} />
          <ModeTab label="Practice" active={mode === 'practice'} onPress={() => setMode('practice')} />
        </View>

        {mode === 'lecture' ? (
          <View style={styles.section}>
            {lesson.lecture.map((phrase) => (
              <GlassPanel key={phrase.id} style={styles.phrase}>
                <VoxaText variant="body" style={styles.phraseText}>
                  {phrase.text}
                </VoxaText>
                {accessToken && ttsAvailable ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Hear phrase ${phrase.id}`}
                    disabled={ttsBusyId !== null}
                    onPress={() => void playPhrase(phrase.id, phrase.text)}
                    style={styles.hear}>
                    <VoxaText variant="caption" style={styles.hearText}>
                      {ttsBusyId === phrase.id ? 'Loading…' : 'Hear it'}
                    </VoxaText>
                  </Pressable>
                ) : null}
              </GlassPanel>
            ))}
            {ttsError ? <VoxaText variant="muted">{ttsError}</VoxaText> : null}
            <VoxaButton title="Go to practice" onPress={() => setMode('practice')} />
          </View>
        ) : (
          <View style={styles.section}>
            <VoxaText variant="body">
              Use these phrases in a conversation. Finishing the session completes this lesson.
            </VoxaText>
            <VoxaButton
              title="Start practice"
              onPress={() => openScenarioPractice(lesson.scenarioId, language, { lessonId: lesson.id })}
            />
            <VoxaButton
              title="Mark lesson complete"
              variant="ghost"
              onPress={async () => {
                await markLessonCompleted(lesson.id);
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
    color: palette.textPrimary,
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
  hear: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  hearText: {
    color: palette.accent,
    fontWeight: '700',
  },
});
