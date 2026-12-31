import { Stack } from 'expo-router';

import { palette } from '@/constants/theme';

export default function LegalLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTransparent: true,
        headerTitle: '',
        headerTintColor: palette.textPrimary,
        animation: 'slide_from_right',
      }}
    />
  );
}
