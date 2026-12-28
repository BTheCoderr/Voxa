import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

import { lavenderPalette, palette, plumPalette } from '@/constants/theme';

export type SurfaceTone = 'ivory' | 'plum' | 'lavender';

/** Lets text and controls pick readable colors for the surface they sit on. */
export const SurfaceToneContext = createContext<SurfaceTone>('ivory');

export function useSurfaceTone(): SurfaceTone {
  return useContext(SurfaceToneContext);
}

/** True when artwork needs its light-on-dark version. */
export function useDarkSurface(): boolean {
  const tone = useSurfaceTone();
  const scheme = useColorScheme();
  return tone === 'plum' || (tone === 'ivory' && scheme === 'dark');
}

export function useSurfaceColors() {
  const tone = useSurfaceTone();
  if (tone === 'plum') return plumPalette;
  if (tone === 'lavender') return lavenderPalette;
  return palette;
}
