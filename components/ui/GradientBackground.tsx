import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { SurfaceToneContext, type SurfaceTone } from '@/components/ui/surfaceTone';
import { palette, plumPalette } from '@/constants/theme';

type Props = ViewProps & {
  children: ReactNode;
  /** `plum` is reserved for immersive moments: welcome and live voice. */
  tone?: SurfaceTone;
};

/** Full-screen canvas. Flat by design; the name is kept so existing screens don't churn. */
export function GradientBackground({ children, style, tone = 'ivory', ...rest }: Props) {
  return (
    <SurfaceToneContext.Provider value={tone}>
      <StatusBar style={tone === 'plum' ? 'light' : 'auto'} />
      <View style={[styles.wrap, tone === 'plum' && styles.plum, style]} {...rest}>
        <View style={styles.content}>{children}</View>
      </View>
    </SurfaceToneContext.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: palette.canvas,
  },
  /** Keeps line lengths readable on iPad. */
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  plum: {
    backgroundColor: plumPalette.canvas,
  },
});
