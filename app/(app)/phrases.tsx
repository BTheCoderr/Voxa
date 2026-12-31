import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAiConsent } from '@/components/practice/useAiConsent';
import { HearButton } from '@/components/practice/HearButton';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { ScrollScreen } from '@/components/ui/ScrollScreen';
import { TextLink } from '@/components/ui/TextLink';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { LaunchLanguage } from '@/constants/scenarios';
import { spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth/AuthContext';
import { DEFAULT_LAUNCH_LANGUAGE, learningPathLabel } from '@/lib/learningPath/display';
import { duePhrases, type SavedPhrase } from '@/lib/phrases/phrasebook';
import { usePhrasebook } from '@/lib/phrases/usePhrasebook';
import { chosenDialect, useCoachingPreferences } from '@/lib/preferences/coaching';
import { getPreferredLanguage } from '@/lib/preferences/storage';
import { toApiLearningPath } from '@/lib/realtime/learningPath';
import { usePhrasePlayback } from '@/lib/tts/usePhrasePlayback';

/** Saved phrases, and a short review of the ones that are due. Everything but playback works offline. */
export default function PhrasesScreen() {
  const { session } = useAuth();
  const { phrases, remove, review } = usePhrasebook();
  const preferences = useCoachingPreferences();
  const [language, setLanguage] = useState<LaunchLanguage>(DEFAULT_LAUNCH_LANGUAGE);
  useEffect(() => {
    void getPreferredLanguage().then((stored) => stored && setLanguage(stored));
  }, []);
  const path = toApiLearningPath(language);
  const [open, setOpen] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const { requestAiConsent, consentScreen } = useAiConsent();
  const playback = usePhrasePlayback({
    accessToken: session?.access_token,
    learningPath: path,
    dialect: chosenDialect(preferences, language),
    scenarioId: 'small_talk',
    requestAiConsent,
  });

  const mine = useMemo(() => phrases.filter((phrase) => phrase.path === path), [path, phrases]);
  const due = duePhrases(phrases, path);
  const next = due[0];

  const answer = (phrase: SavedPhrase, remembered: boolean) => {
    setOpen(false);
    setReviewed((count) => count + 1);
    void review(phrase.id, remembered);
  };

  return (
    <ScrollScreen title="Saved phrases" intro={`${learningPathLabel(path)}. Kept on this phone, so you can review offline.`}>
      {consentScreen}
      {next ? (
        <GlassPanel style={styles.card}>
          <VoxaText variant="caption">
            {due.length === 1 ? '1 phrase to review' : `${due.length} phrases to review`}
          </VoxaText>
          <VoxaText variant="title">{reviewPrompt(next)}</VoxaText>
          {open ? (
            <>
              <VoxaText variant="lead">{next.text}</VoxaText>
              {next.meaning && reviewPrompt(next) !== next.meaning ? (
                <VoxaText variant="body">{next.meaning}</VoxaText>
              ) : null}
              {next.note ? <VoxaText variant="body">{next.note}</VoxaText> : null}
              <HearButton text={next.text} playback={playback} />
              <VoxaButton title="I remembered it" onPress={() => answer(next, true)} />
              <VoxaButton title="Show it again tomorrow" variant="ghost" onPress={() => answer(next, false)} />
            </>
          ) : (
            <VoxaButton title="Show the answer" onPress={() => setOpen(true)} />
          )}
        </GlassPanel>
      ) : reviewed > 0 ? (
        <GlassPanel>
          <VoxaText variant="lead">That’s all for today.</VoxaText>
          <VoxaText variant="body">Phrases you remember come back later each time.</VoxaText>
        </GlassPanel>
      ) : null}

      {mine.length === 0 ? (
        <GlassPanel>
          <VoxaText variant="body">
            Tap “Save phrase” under a correction, or “Break it down” under a reply, and it appears here.
          </VoxaText>
        </GlassPanel>
      ) : (
        <View>
          {mine.map((phrase) => (
            <View key={phrase.id} style={styles.item}>
              <VoxaText variant="lead">{phrase.text}</VoxaText>
              {phrase.meaning ? <VoxaText variant="body">{phrase.meaning}</VoxaText> : null}
              {phrase.original ? <VoxaText variant="caption">You first said: {phrase.original}</VoxaText> : null}
              <View style={styles.actions}>
                <HearButton text={phrase.text} playback={playback} />
                <TextLink
                  icon="trash-outline"
                  label="Remove"
                  accessibilityLabel={`Remove: ${phrase.text}`}
                  onPress={() => void remove(phrase.id)}
                />
              </View>
            </View>
          ))}
        </View>
      )}
      {playback.error ? <VoxaText variant="caption">{playback.error}</VoxaText> : null}
    </ScrollScreen>
  );
}

/** What to recall the phrase from: its meaning, the learner's first try, or the start of the phrase. */
function reviewPrompt({ meaning, original, text }: SavedPhrase): string {
  if (meaning) return meaning;
  if (original) return `Say this better: ${original}`;
  const words = text.split(' ');
  return words.length > 2 ? `Finish this: ${words.slice(0, Math.ceil(words.length / 3)).join(' ')}…` : 'What was this phrase for?';
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  item: {
    paddingVertical: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.lg,
  },
});
