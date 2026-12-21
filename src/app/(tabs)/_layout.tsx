import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '@/theme/theme';

export default function TabsLayout() {
  const router = useRouter();

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: Theme.colors.surface,
        },
        headerShadowVisible: false,
        headerTitleStyle: {
          fontSize: 18,
          fontWeight: '700',
          color: Theme.colors.textPrimary,
        },
        tabBarActiveTintColor: Theme.colors.primaryDark,
        tabBarInactiveTintColor: Theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: Theme.colors.surface,
          borderTopColor: Theme.colors.border,
          borderTopWidth: 1,
          height: 66,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dan',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="today-outline"
              size={size}
              color={typeof color === 'string' ? color : Theme.colors.textMuted}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="foods"
        options={{
          title: 'Živila',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="search-outline"
              size={size}
              color={typeof color === 'string' ? color : Theme.colors.textMuted}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="scan-placeholder"
        options={{
          title: '',
          tabBarLabel: () => null,
          tabBarButton: () => (
            <View style={styles.centerSlot}>
              <Pressable
                style={({ pressed }) => [styles.scannerFab, pressed && styles.scannerFabPressed]}
                onPress={() => router.push('/scanner')}
                accessibilityLabel="Skeniraj črtno kodo"
                testID="tab-scanner-button"
              >
                <Ionicons name="barcode-outline" size={26} color={Theme.colors.textOnPrimary} />
              </Pressable>
            </View>
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            router.push('/scanner');
          },
        }}
      />

      <Tabs.Screen
        name="stats"
        options={{
          title: 'Statistika',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="bar-chart-outline"
              size={size}
              color={typeof color === 'string' ? color : Theme.colors.textMuted}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="goals"
        options={{
          title: 'Cilji',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="flag-outline"
              size={size}
              color={typeof color === 'string' ? color : Theme.colors.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerFab: {
    width: 58,
    height: 58,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    borderWidth: 4,
    borderColor: Theme.colors.surface,
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 6,
  },
  scannerFabPressed: {
    backgroundColor: Theme.colors.primaryDark,
    transform: [{ scale: 0.96 }],
  },
});
