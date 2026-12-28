import { Stack } from 'expo-router';

import { stackAnimation } from '@/lib/navigation/stackAnimation';

export default function LegalLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerTransparent: true,
        headerTitle: '',
        headerTintColor: '#F4F7FF',
        animation: stackAnimation('slide_from_right'),
      }}
    />
  );
}
