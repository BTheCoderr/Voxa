import { Stack } from 'expo-router';

import { palette } from '@/constants/theme';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTransparent: true,
        headerTitle: '',
        headerTintColor: palette.textPrimary,
      }}
    />
  );
}
