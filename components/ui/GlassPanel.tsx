import { StyleSheet, View, type ViewProps } from 'react-native';

import { SurfaceToneContext, type SurfaceTone } from '@/components/ui/surfaceTone';
import { palette, plumPalette, radii } from '@/constants/theme';

type Props = ViewProps & {
  children: React.ReactNode;
  tone?: SurfaceTone;
};

/** Flat card. A light panel on a plum screen resets its contents to the ivory colors. */
export function GlassPanel({ children, style, tone = 'ivory', ...rest }: Props) {
  return (
    <SurfaceToneContext.Provider value={tone}>
      <View style={[styles.panel, tone === 'plum' && styles.plum, tone === 'lavender' && styles.lavender, style]} {...rest}>
        {children}
      </View>
    </SurfaceToneContext.Provider>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: radii.lg,
    backgroundColor: palette.panel,
    padding: 16,
    overflow: 'hidden',
  },
  lavender: {
    backgroundColor: palette.selected,
  },
  plum: {
    backgroundColor: plumPalette.canvas,
  },
});
