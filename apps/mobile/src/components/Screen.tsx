import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, gradients, layout, radii, spacing, type GradientColors } from '@/theme';

type ScreenVariant = 'canvas' | 'purple' | 'gold' | 'soft';

export function Screen({
  children,
  variant = 'canvas',
  scroll = true,
  padded = true,
  tab = false,
  contentStyle,
  background,
  showsVerticalScrollIndicator = false,
}: {
  children: React.ReactNode;
  variant?: ScreenVariant;
  scroll?: boolean;
  padded?: boolean;
  tab?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  background?: GradientColors;
  showsVerticalScrollIndicator?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const isDark = variant === 'purple';
  const bottomPad = (tab ? layout.tabBarHeight + insets.bottom + 20 : insets.bottom + (padded ? 32 : 0)) as number;
  const bg = background ?? (variant === 'purple' ? gradients.splash : variant === 'gold' ? gradients.goldSoft : variant === 'soft' ? gradients.canvas : gradients.canvas);

  const inner = (
    <View
      style={[
        { paddingHorizontal: padded ? layout.screenPadding : 0, paddingTop: 8, paddingBottom: bottomPad, width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' },
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <LinearGradient colors={bg} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.root}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {variant === 'purple' ? <View pointerEvents="none" style={styles.purpleGlow} /> : null}
      {scroll ? (
        <ScrollView
          style={styles.root}
          contentContainerStyle={{ paddingTop: insets.top, flexGrow: 1 }}
          showsVerticalScrollIndicator={showsVerticalScrollIndicator}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          {inner}
        </ScrollView>
      ) : (
        <View style={[styles.root, { paddingTop: insets.top }]}>{inner}</View>
      )}
    </LinearGradient>
  );
}

export function PageHeader({
  title,
  subtitle,
  light = false,
  right,
  onBack,
  compact = false,
  style,
}: {
  title?: string;
  subtitle?: string;
  light?: boolean;
  right?: React.ReactNode;
  onBack?: () => void;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.header, compact && { paddingBottom: 6 }, style]}>
      <View style={styles.headerRow}>
        <Pressable
          onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/(tabs)')))} 
          style={[styles.backButton, { backgroundColor: light ? 'rgba(255,255,255,0.12)' : colors.surface, borderColor: light ? 'rgba(255,255,255,0.16)' : colors.line }]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={light ? colors.white : colors.ink} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 12 }}>
          {title ? <Text style={[styles.headerTitle, { color: light ? colors.white : colors.ink }]} numberOfLines={1}>{title}</Text> : null}
          {subtitle ? <Text style={[styles.headerSubtitle, { color: light ? 'rgba(255,255,255,0.6)' : colors.muted }]} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        {right ? <View style={styles.headerRight}>{right}</View> : null}
      </View>
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  tone = 'light',
  size = 42,
  accessibilityLabel,
  badge,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  tone?: 'light' | 'dark' | 'purple';
  size?: number;
  accessibilityLabel: string;
  badge?: number;
}) {
  const palette = {
    light: { bg: colors.surface, ic: colors.ink, br: colors.line },
    dark: { bg: 'rgba(255,255,255,0.12)', ic: colors.white, br: 'rgba(255,255,255,0.18)' },
    purple: { bg: colors.purpleTint, ic: colors.purple, br: 'transparent' },
  }[tone];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.bg,
          borderWidth: 1,
          borderColor: palette.br,
          alignItems: 'center',
          justifyContent: 'center',
        },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Ionicons name={icon} size={20} color={palette.ic} />
      {badge && badge > 0 ? (
        <View style={styles.iconBadge}>
          <Text style={styles.iconBadgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function ScreenBody({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ padding: spacing.lg }, style]}>{children}</View>;
}

export function Pill({ children, tone = 'purple' }: { children: React.ReactNode; tone?: 'purple' | 'white' | 'gold' }) {
  const palettes = {
    purple: { bg: colors.purpleTint, fg: colors.purple },
    white: { bg: 'rgba(255,255,255,0.14)', fg: colors.white },
    gold: { bg: colors.goldTint, fg: colors.warning },
  }[tone];
  return (
    <View style={{ backgroundColor: palettes.bg, borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 5, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10.5, color: palettes.fg }}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  purpleGlow: {
    position: 'absolute',
    top: -120,
    right: -100,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(246,185,0,0.10)',
  },
  header: { paddingBottom: 12, width: '100%' },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  backButton: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  headerTitle: { fontFamily: 'Inter_700Bold', fontSize: 17, letterSpacing: -0.2 },
  headerSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 11.5, marginTop: 1 },
  headerRight: { marginLeft: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  iconBadgeText: { fontFamily: 'Inter_800ExtraBold', fontSize: 8, color: colors.ink },
});
