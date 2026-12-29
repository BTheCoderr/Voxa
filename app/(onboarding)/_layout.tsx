import { Stack } from 'expo-router';

import { stackAnimation } from '@/lib/navigation/stackAnimation';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: stackAnimation('slide_from_right'),
        contentStyle: { backgroundColor: 'transparent' },
      }}
    />
  );
}
