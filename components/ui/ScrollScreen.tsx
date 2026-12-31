import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/ui/BackButton';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaText } from '@/components/ui/VoxaText';
import { spacing } from '@/constants/theme';

type Props = { title: string; intro?: string; onBack?: () => void; children: ReactNode };

/** A page that scrolls under a back button and its title. */
export function ScrollScreen({ title, intro, onBack, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <BackButton onPress={onBack} />
        <VoxaText variant="hero" accessibilityRole="header">
          {title}
        </VoxaText>
        {intro ? <VoxaText variant="body">{intro}</VoxaText> : null}
        {children}
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
});
