import { Ionicons } from '@expo/vector-icons';
import { BottomTabBarProps } from 'expo-router/js-tabs';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, gradients, radii, shadows } from '@/theme';

const TAB_META: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }> = {
  index: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  collections: { label: 'Collections', icon: 'grid-outline', activeIcon: 'grid' },
  messages: { label: 'Messages', icon: 'mail-outline', activeIcon: 'mail' },
  profile: { label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
};

export function UbuntuTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 10);
  const routes = state.routes.filter((route) => TAB_META[route.name]);

  const renderTab = (route: (typeof routes)[number]) => {
    const meta = TAB_META[route.name];
    const index = state.routes.indexOf(route);
    const focused = state.index === index;
    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) {
        void Haptics.selectionAsync().catch(() => undefined);
        navigateToTab(route.key);
      }
    };
    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        style={styles.tab}
        accessibilityRole="tab"
        accessibilityState={focused ? { selected: true } : {}}
        accessibilityLabel={meta.label}
      >
        <Ionicons name={focused ? meta.activeIcon : meta.icon} size={21} color={focused ? colors.purple : colors.mutedLight} />
        <Text style={[styles.label, focused && styles.labelActive]}>{meta.label}</Text>
        {focused ? <View style={styles.activeDot} /> : null}
      </Pressable>
    );
  };

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: bottom }]}>
      <View style={styles.bar}>
        {routes.slice(0, 2).map(renderTab)}
        <View style={styles.sendSlot}>
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
              router.push('/templates?mode=send');
            }}
            accessibilityRole="button"
            accessibilityLabel="Create a message"
            style={styles.sendPress}
          >
            <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sendButton}>
              <Ionicons name="add" size={29} color={colors.ink} />
            </LinearGradient>
            <Text style={styles.sendLabel}>Send</Text>
          </Pressable>
        </View>
        {routes.slice(2).map(renderTab)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 520,
    height: 68,
    backgroundColor: 'rgba(255,255,255,0.98)',
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: 'rgba(236,230,243,0.9)',
    paddingHorizontal: 6,
    ...shadows.lifted,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, height: '100%' },
  label: { fontFamily: 'Inter_500Medium', fontSize: 9.5, color: colors.mutedLight, letterSpacing: 0.1 },
  labelActive: { fontFamily: 'Inter_700Bold', color: colors.purple },
  activeDot: { position: 'absolute', bottom: 5, width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: colors.gold },
  sendSlot: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', height: '100%' },
  sendPress: { alignItems: 'center', marginTop: -21 },
  sendButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3.5,
    borderColor: colors.white,
    ...shadows.gold,
  },
  sendLabel: { fontFamily: 'Inter_700Bold', fontSize: 9.5, color: colors.ink, marginTop: 2 },
});
