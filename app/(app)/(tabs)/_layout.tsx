import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { palette, radii } from '@/constants/theme';
import { t } from '@/lib/i18n/core';

type IconName = ComponentProps<typeof Ionicons>['name'];

function tabIcon(name: IconName, activeName: IconName) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? activeName : name} size={24} color={color as string} />;
  };
}

export default function AppTabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: palette.canvas,
          borderTopColor: palette.line,
          elevation: 0,
          height: 68 + insets.bottom,
          paddingTop: 6,
          paddingHorizontal: 8,
        },
        tabBarItemStyle: {
          height: 56,
          marginHorizontal: 4,
          borderRadius: radii.md,
          overflow: 'hidden',
        },
        tabBarActiveBackgroundColor: palette.selected,
        tabBarActiveTintColor: palette.onSelected,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}>
      <Tabs.Screen name="index" options={{ title: t('Home'), tabBarIcon: tabIcon('home-outline', 'home') }} />
      <Tabs.Screen
        name="library"
        options={{ title: t('Library'), tabBarIcon: tabIcon('layers-outline', 'layers') }}
      />
      <Tabs.Screen
        name="progress"
        options={{ title: t('Progress'), tabBarIcon: tabIcon('stats-chart-outline', 'stats-chart') }}
      />
      <Tabs.Screen name="profile" options={{ title: t('Profile'), tabBarIcon: tabIcon('person-outline', 'person') }} />
    </Tabs>
  );
}
