import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GuideCheck, Reading } from '@/components/guides/GuideCheck';
import { GuideRecall } from '@/components/guides/GuideRecall';
import { HearButton } from '@/components/practice/HearButton';
import { useAiConsent } from '@/components/practice/useAiConsent';
import { BackButton } from '@/components/ui/BackButton';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { SegmentTabs } from '@/components/ui/SegmentTabs';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { findGuide, type Guide } from '@/constants/guides';
import { getTrack } from '@/constants/languages';
import { palette, spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth/AuthContext';
import { readingFor } from '@/lib/guides/guides';
import { finishGuide, useGuideProgress } from '@/lib/guides/useGuideProgress';
import { t } from '@/lib/i18n/core';
import { useCoachingPreferences } from '@/lib/preferences/coaching';
import { practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import { toApiLearningPath } from '@/lib/realtime/learningPath';
import { usePhrasePlayback, type PhrasePlayback } from '@/lib/tts/usePhrasePlayback';

type Part = 'learn' | 'check' | 'say';

export default function GuideScreen() {
  const { guideId } = useLocalSearchParams<{ guideId: string }>();
  const guide = findGuide(guideId);

  if (!guide) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <VoxaText variant="title">{t('Guide not found')}</VoxaText>
          <VoxaButton title={t('Go back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)/library'))} />
        </View>
      </GradientBackground>
    );
  }
  return <GuideDetail key={guide.id} guide={guide} />;
}

function GuideDetail({ guide }: { guide: Guide }) {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const scroll = useRef<ScrollViewInstance>(null);
  const [part, setPart] = useState<Part>('learn');
  const coaching = useCoachingPreferences();
  const finished = guide.id in useGuideProgress();
  const { requestAiConsent, consentScreen } = useAiConsent();
  const path = toApiLearningPath(guide.language);
  const playback = usePhrasePlayback({
    accessToken: session?.access_token,
    learningPath: path,
    scenarioId: guide.scenarioId,
    requestAiConsent,
  });

  const go = (next: Part) => {
    setPart(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const reading = (text: string) => (guide.language === 'mandarin' && coaching.romanization ? readingFor(text) : undefined);

  return (
    <GradientBackground>
      {consentScreen}
      <ScrollView
        ref={scroll}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xxl }]}
        showsVerticalScrollIndicator={false}>
        <BackButton />
        <VoxaText variant="caption" style={styles.overline}>
          {[practiceLevelLabel(guide.level), t('{minutes} min', { minutes: guide.minutes }), finished ? t('Completed') : ''].filter(Boolean).join(' · ')}
        </VoxaText>
        <VoxaText variant="hero" accessibilityRole="header">
          {guide.title}
        </VoxaText>
        <VoxaText variant="body">{guide.question}</VoxaText>

        <SegmentTabs
          tabs={[
            { id: 'learn', label: t('Learn') },
            { id: 'check', label: t('Check') },
            { id: 'say', label: t('Say it') },
          ]}
          value={part}
          onChange={go}
        />

        <View style={styles.part}>
          {part === 'learn' ? (
            <GuideLesson guide={guide} playback={playback} reading={reading} showRoman={coaching.romanization} onContinue={() => go('check')} />
          ) : part === 'check' ? (
            <GuideCheck guide={guide} reading={reading} onPassed={() => void finishGuide(guide.id)} onContinue={() => go('say')} />
          ) : (
            <GuideRecall
              guide={guide}
              playback={playback}
              showRoman={coaching.romanization}
              tools={{ path, locale: getTrack(guide.language)?.speechLocale ?? null, pauseSeconds: coaching.listenPause }}
            />
          )}
        </View>
      </ScrollView>
    </GradientBackground>
  );
}

type LessonProps = {
  guide: Guide;
  playback: PhrasePlayback;
  reading: (text: string) => string | undefined;
  showRoman: boolean;
  onContinue: () => void;
};

function GuideLesson({ guide, playback, reading, showRoman, onContinue }: LessonProps) {
  return (
    <>
      <View style={styles.group}>
        {guide.explain.map((paragraph) => (
          <View key={paragraph}>
            <VoxaText variant="body" style={styles.strong}>
              {paragraph}
            </VoxaText>
            <Reading text={reading(paragraph)} />
          </View>
        ))}
      </View>

      <Heading>{t('The pattern')}</Heading>
      <GlassPanel style={styles.group}>
        {guide.pattern.map(({ say, when }) => (
          <View key={when}>
            <VoxaText variant="caption">{when}</VoxaText>
            <VoxaText variant="lead">{say}</VoxaText>
            <Reading text={reading(say)} />
          </View>
        ))}
      </GlassPanel>

      <Heading>{t('Examples')}</Heading>
      {guide.examples.map(({ means, roman, text }) => (
        <GlassPanel key={text} tone="lavender" style={styles.card}>
          <VoxaText variant="lead" style={styles.bold}>
            {text}
          </VoxaText>
          {showRoman && roman ? <VoxaText variant="body">{roman}</VoxaText> : null}
          <VoxaText variant="caption">{means}</VoxaText>
          <HearButton text={text} playback={playback} />
        </GlassPanel>
      ))}
      {playback.error ? <VoxaText variant="muted">{playback.error}</VoxaText> : null}

      <Heading>{t('Common mistakes')}</Heading>
      {guide.mistakes.map(({ right, why, wrong }) => (
        <GlassPanel key={wrong} style={styles.card}>
          <View>
            <VoxaText variant="caption">{t('Not this')}</VoxaText>
            <VoxaText variant="body">{wrong}</VoxaText>
            <Reading text={reading(wrong)} />
          </View>
          <View>
            <VoxaText variant="caption">{t('Say this')}</VoxaText>
            <VoxaText variant="lead" style={styles.bold}>
              {right}
            </VoxaText>
            <Reading text={reading(right)} />
          </View>
          <VoxaText variant="body">{why}</VoxaText>
          <Reading text={reading(why)} />
        </GlassPanel>
      ))}

      <VoxaButton title={t('Check yourself')} onPress={onContinue} />
    </>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <VoxaText variant="title" accessibilityRole="header" style={styles.heading}>
      {children}
    </VoxaText>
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
  part: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  group: {
    gap: spacing.md,
  },
  card: {
    gap: spacing.sm,
  },
  heading: {
    marginTop: spacing.sm,
  },
  strong: {
    color: palette.textPrimary,
  },
  bold: {
    fontWeight: '700',
  },
});
