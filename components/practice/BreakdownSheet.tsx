import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SurfaceToneContext } from '@/components/ui/surfaceTone';
import { TextLink } from '@/components/ui/TextLink';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, radii, spacing } from '@/constants/theme';
import type { PhraseBreakdown } from '@/lib/ai/providers/types';
import { usePhrasebook } from '@/lib/phrases/usePhrasebook';
import { t } from '@/lib/i18n/core';

type Props = {
  /** The line to explain, or null when closed. */
  text: string | null;
  path: string;
  load: (text: string) => Promise<PhraseBreakdown>;
  onClose: () => void;
};

/** One line, word by word. Asks first, because it uses one of the learner's coach replies. */
export function BreakdownSheet({ text, path, load, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { isSaved, toggle } = usePhrasebook();
  const [breakdown, setBreakdown] = useState<PhraseBreakdown | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBreakdown(null);
    setBusy(false);
    setError(null);
  }, [text]);

  const explain = async (line: string) => {
    setBusy(true);
    setError(null);
    try {
      setBreakdown(await load(line));
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Voxa can’t break this line down right now.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={text !== null} transparent animationType="fade" onRequestClose={onClose}>
      <SurfaceToneContext.Provider value="ivory">
        <View style={styles.wrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Close')}
            onPress={onClose}
            style={[StyleSheet.absoluteFill, styles.backdrop]}
          />
          <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <VoxaText variant="title" accessibilityRole="header">{t('Break it down')}</VoxaText>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
              <VoxaText variant="lead">{text ?? ''}</VoxaText>
              {breakdown ? (
                <>
                  <VoxaText variant="muted">{breakdown.translation}</VoxaText>
                  {breakdown.parts.map((part, index) => {
                    const saved = isSaved(path, part.text);
                    return (
                      <View key={`${index}-${part.text}`} style={styles.part}>
                        <View style={styles.partCopy}>
                          <VoxaText variant="lead" style={styles.word}>
                            {part.text}
                          </VoxaText>
                          {part.romanized ? <VoxaText variant="caption">{part.romanized}</VoxaText> : null}
                          <VoxaText variant="body">{part.meaning}</VoxaText>
                        </View>
                        <TextLink
                          icon={saved ? 'bookmark' : 'bookmark-outline'}
                          label={saved ? t('Saved') : t('Save')}
                          selected={saved}
                          accessibilityLabel={`${saved ? t('Remove from saved phrases') : t('Save')}: ${part.text}`}
                          onPress={() => void toggle({ kind: 'word', path, text: part.text, meaning: part.meaning })}
                        />
                      </View>
                    );
                  })}
                  {breakdown.grammar ? <VoxaText variant="body">{breakdown.grammar}</VoxaText> : null}
                </>
              ) : busy ? (
                <ActivityIndicator color={palette.accent} />
              ) : (
                <>
                  <VoxaText variant="body">{t('See what each part means and how the sentence works.')}</VoxaText>
                  <VoxaText variant="caption">{t('This uses one coach reply.')}</VoxaText>
                  {error ? (
                    <VoxaText variant="body" style={styles.error}>
                      {error}
                    </VoxaText>
                  ) : null}
                  <VoxaButton title={error ? t('Try again') : t('Explain this line')} onPress={() => text && void explain(text)} />
                </>
              )}
              {text ? (
                <TextLink
                  icon={isSaved(path, text) ? 'bookmark' : 'bookmark-outline'}
                  label={isSaved(path, text) ? t('Line saved') : t('Save this line')}
                  selected={isSaved(path, text)}
                  onPress={() =>
                    void toggle({ kind: 'phrase', path, text, meaning: breakdown?.translation, note: breakdown?.grammar })
                  }
                />
              ) : null}
            </ScrollView>
            <VoxaButton title={t('Close')} variant="plain" onPress={onClose} />
          </View>
        </View>
      </SurfaceToneContext.Provider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: 'rgba(33, 15, 38, 0.55)',
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '85%',
    alignSelf: 'center',
    padding: spacing.lg,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: palette.fill,
  },
  scroll: {
    flexGrow: 0,
  },
  content: {
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  part: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.line,
  },
  partCopy: {
    flex: 1,
  },
  word: {
    fontWeight: '700',
  },
  error: {
    color: palette.danger,
  },
});
