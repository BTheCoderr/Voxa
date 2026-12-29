import { Stack } from 'expo-router';

import { stackAnimation } from '@/lib/navigation/stackAnimation';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: stackAnimation('fade') }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="text-practice/[scenarioId]"
        options={{
          presentation: 'fullScreenModal',
          animation: stackAnimation('slide_from_bottom'),
        }}
      />
      <Stack.Screen
        name="conversation/[scenarioId]"
        options={{
          presentation: 'fullScreenModal',
          animation: stackAnimation('slide_from_bottom'),
        }}
      />
      <Stack.Screen
        name="history"
        options={{
          presentation: 'modal',
          headerShown: true,
          headerTransparent: true,
          headerTitle: '',
          headerTintColor: '#301938',
        }}
      />
      <Stack.Screen
        name="history/[conversationId]"
        options={{
          headerShown: true,
          headerTransparent: true,
          headerTitle: '',
          headerTintColor: '#301938',
          animation: stackAnimation('slide_from_right'),
        }}
      />
      <Stack.Screen
        name="trends"
        options={{
          presentation: 'modal',
          headerShown: true,
          headerTransparent: true,
          headerTitle: '',
          headerTintColor: '#301938',
        }}
      />
      <Stack.Screen
        name="mastery"
        options={{
          presentation: 'modal',
          headerShown: true,
          headerTransparent: true,
          headerTitle: '',
          headerTintColor: '#301938',
        }}
      />
      <Stack.Screen
        name="plus"
        options={{
          presentation: 'fullScreenModal',
          animation: stackAnimation('slide_from_bottom'),
        }}
      />
      <Stack.Screen
        name="retention-preview"
        options={{
          presentation: 'modal',
          headerShown: false,
          animation: stackAnimation('slide_from_bottom'),
        }}
      />
      <Stack.Screen
        name="debug-health"
        options={{
          presentation: 'modal',
          headerShown: true,
          headerTransparent: true,
          headerTitle: '',
          headerTintColor: '#301938',
        }}
      />
    </Stack>
  );
}
