import { Stack } from 'expo-router';

import { palette } from '@/constants/theme';
import { stackAnimation } from '@/lib/navigation/stackAnimation';

export default function AuthDeepLinkLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.void },
        animation: stackAnimation('fade'),
      }}
    />
  );
}
