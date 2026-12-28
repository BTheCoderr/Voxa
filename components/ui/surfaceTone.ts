import { createContext, useContext } from 'react';

import { palette, plumPalette } from '@/constants/theme';

export type SurfaceTone = 'ivory' | 'plum';

/** Lets text and controls pick readable colors for the surface they sit on. */
export const SurfaceToneContext = createContext<SurfaceTone>('ivory');

export function useSurfaceTone(): SurfaceTone {
  return useContext(SurfaceToneContext);
}

export function useSurfaceColors() {
  return useSurfaceTone() === 'plum' ? plumPalette : palette;
}
