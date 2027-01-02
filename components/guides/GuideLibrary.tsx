import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { getGuides, type Guide } from '@/constants/guides';
import type { LaunchLanguage } from '@/constants/scenarios';
import { palette, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { LEVEL_ORDER, nextGuide, searchGuides } from '@/lib/guides/guides';
import { useGuideProgress } from '@/lib/guides/useGuideProgress';
import { interfaceLanguage, t } from '@/lib/i18n/core';
import { practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import type { UserLevel } from '@/lib/realtime/types';
import { pointingIcon } from '@/lib/text/direction';

type Props = { language: LaunchLanguage; level: UserLevel };

function openGuide(guide: Guide, source: string): void {
  trackEvent('guide_opened', { guide_id: guide.id, learning_path: guide.language, source });
  router.push({ pathname: '/(app)/guide/[guideId]', params: { guideId: guide.id } });
}

/** Every guide for a language, open from the start. Nothing here is locked or needs a connection. */
export function GuideLibrary({ language, level }: Props) {
  const [query, setQuery] = useState('');
  const done = useGuideProgress();
  const guides = getGuides(language);

  if (guides.length === 0) {
    return <VoxaText variant="body">{t('There are no guides for this language yet. The guided lessons below teach it step by step.')}</VoxaText>;
  }

  const searching = query.trim().length > 0;
  const found = searchGuides(guides, query);
  const next = nextGuide(guides, level, done);
  const finished = guides.filter(({ id }) => id in done).length;

  return (
    <View style={styles.library}>
      <VoxaText variant="body">{t('Short guides that explain how the language works, and why. Open any of them.')}</VoxaText>
      {interfaceLanguage() === 'en' ? null : <VoxaText variant="caption">{t('The guides are written in English for now.')}</VoxaText>}

      <TextInput
        accessibilityLabel={t('Search the guides')}
        placeholder={t('Search the guides')}
        placeholderTextColor={palette.textMuted}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
        returnKeyType="search"
        style={styles.input}
      />

      {searching ? (
        found.length > 0 ? (
          <View>
            {found.map((guide) => (
              <GuideRow key={guide.id} guide={guide} done={guide.id in done} onPress={() => openGuide(guide, 'search')} />
            ))}
          </View>
        ) : (
          <VoxaText variant="body">{t('Nothing found. Try one word, such as “past” or “polite”.')}</VoxaText>
        )
      ) : (
        <>
          {next ? (
            <GlassPanel style={styles.next}>
              <VoxaText variant="caption">{finished > 0 ? t('Up next') : t('A good place to start')}</VoxaText>
              <VoxaText variant="title">{next.title}</VoxaText>
              <VoxaText variant="body">{next.question}</VoxaText>
              <VoxaButton title={t('Open guide')} onPress={() => openGuide(next, 'next')} />
            </GlassPanel>
          ) : null}
          <VoxaText variant="caption">{t('{finished} of {count} guides finished', { finished, count: guides.length })}</VoxaText>
          {LEVEL_ORDER.map((name) => {
            const group = guides.filter((guide) => guide.level === name);
            return group.length > 0 ? (
              <View key={name}>
                <VoxaText variant="lead" accessibilityRole="header" style={styles.level}>
                  {practiceLevelLabel(name)}
                </VoxaText>
                {group.map((guide) => (
                  <GuideRow key={guide.id} guide={guide} done={guide.id in done} onPress={() => openGuide(guide, 'list')} />
                ))}
              </View>
            ) : null;
          })}
        </>
      )}
    </View>
  );
}

function GuideRow({ guide, done, onPress }: { guide: Guide; done: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={done ? `${guide.title}, ${t('Completed')}` : guide.title}
      accessibilityHint={guide.question}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Ionicons name={done ? 'checkmark-circle' : 'book-outline'} size={26} color={palette.textPrimary} />
      <View style={styles.copy}>
        <VoxaText variant="lead" style={styles.title}>
          {guide.title}
        </VoxaText>
        <VoxaText variant="caption">{guide.question}</VoxaText>
        <VoxaText variant="caption" style={styles.meta}>
          {t('{minutes} min', { minutes: guide.minutes })}
        </VoxaText>
      </View>
      <Ionicons name={pointingIcon('chevron-forward')} size={20} color={palette.textPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  library: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
  input: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: palette.controlLine,
    backgroundColor: palette.fill,
    color: palette.textPrimary,
    fontSize: 16,
  },
  next: {
    gap: spacing.sm,
  },
  level: {
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontWeight: '700',
  },
  meta: {
    color: palette.accent,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
