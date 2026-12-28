import { createContext, useContext, type ReactNode } from 'react';

export type VoxaAppearance = 'light' | 'immersive';

const AppearanceContext = createContext<VoxaAppearance>('light');

export function AppearanceProvider({
  value,
  children,
}: {
  value: VoxaAppearance;
  children: ReactNode;
}) {
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useVoxaAppearance(): VoxaAppearance {
  return useContext(AppearanceContext);
}
