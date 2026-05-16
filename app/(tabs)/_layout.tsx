import { useThemeContext } from '@/components/ThemeContext';
import { Tabs } from 'expo-router';
import { FileText, LayoutGrid, Mic, ClockArrowUp } from 'lucide-react-native';
import React from 'react';

export default function TabLayout() {
  const { theme } = useThemeContext();
  const isDark = theme === 'dark';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#7C3AED',
        tabBarInactiveTintColor: isDark ? '#64748B' : '#94A3B8',
        headerShown: false,
        tabBarStyle: {
          height: 80,
          paddingBottom: 20,
          paddingTop: 10,
          borderTopWidth: 1,
          borderTopColor: isDark ? '#1E293B' : '#F1F5F9',
          backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        }
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <LayoutGrid size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: 'Text Lab',
          tabBarIcon: ({ color }) => <FileText size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="three"
        options={{
          title: 'Voice Lab',
          tabBarIcon: ({ color }) => <Mic size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="four"
        options={{
          title: 'History',
          tabBarIcon: ({ color }) => <ClockArrowUp size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}

