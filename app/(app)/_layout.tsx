import { Stack } from 'expo-router';

import { palette } from '@/constants/theme';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="text-practice/[scenarioId]"
        options={{
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen
        name="conversation/[scenarioId]"
        options={{
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen
        name="plus"
        options={{
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen name="guide/[guideId]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="lesson-map" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="lesson/[lessonId]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen
        name="history"
        options={{
          presentation: 'modal',
          headerShown: true,
          headerTransparent: true,
          headerTitle: '',
          headerTintColor: palette.textPrimary,
        }}
      />
      <Stack.Screen
        name="history/[conversationId]"
        options={{
          headerShown: true,
          headerTransparent: true,
          headerTitle: '',
          headerTintColor: palette.textPrimary,
          animation: 'slide_from_right',
        }}
      />
      <Stack.Screen
        name="trends"
        options={{
          presentation: 'modal',
          headerShown: true,
          headerTransparent: true,
          headerTitle: '',
          headerTintColor: palette.textPrimary,
        }}
      />
      <Stack.Screen
        name="mastery"
        options={{
          presentation: 'modal',
          headerShown: true,
          headerTransparent: true,
          headerTitle: '',
          headerTintColor: palette.textPrimary,
        }}
      />
      <Stack.Screen
        name="debug-health"
        options={{
          presentation: 'modal',
          headerShown: true,
          headerTransparent: true,
          headerTitle: '',
          headerTintColor: palette.textPrimary,
        }}
      />
    </Stack>
  );
}
