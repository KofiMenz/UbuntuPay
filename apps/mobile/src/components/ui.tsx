import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';

import { colors, gradients, radii, shadows, spacing, typography } from '@/theme';

export type TextVariant = keyof typeof typography;

export function AppText({
  variant = 'body',
  style,
  color,
  children,
  ...rest
}: TextProps & { variant?: TextVariant; color?: string }) {
  return (
    <Text {...rest} style={[typography[variant], color ? { color } : null, style]}>
      {children}
    </Text>
  );
}

export function PressableScale({
  children,
  onPress,
  disabled,
  style,
  haptic = true,
  accessibilityLabel,
  accessibilityRole = 'button',
}: {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link' | 'tab';
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const animate = (to: number) =>
    Animated.spring(scale, { toValue: to, useNativeDriver: true, speed: 30, bounciness: 4 }).start();

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        disabled={disabled}
        onPressIn={() => animate(0.975)}
        onPressOut={() => animate(1)}
        onPress={() => {
          if (disabled) return;
          if (haptic) {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
          }
          onPress?.();
        }}
        style={({ pressed }) => [pressed && !disabled ? { opacity: 0.92 } : null, disabled ? { opacity: 0.55 } : null]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  fullWidth = true,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'purple' | 'outline' | 'ghost' | 'white' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  iconRight?: React.ComponentProps<typeof Ionicons>['name'];
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const heights = { sm: 42, md: 50, lg: 56 } as const;
  const fontSizes = { sm: 13, md: 15, lg: 16 } as const;
  const textColors = {
    primary: colors.ink,
    purple: colors.white,
    outline: colors.purple,
    ghost: colors.purple,
    white: colors.purple,
    danger: colors.danger,
  } as const;
  const isGradient = variant === 'primary' || variant === 'purple';
  const gradientColors = variant === 'primary' ? gradients.gold : gradients.purpleLift;

  const content = (
    <View style={styles.buttonInner}>
      {loading ? (
        <ActivityIndicator color={textColors[variant]} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={fontSizes[size] + 3} color={textColors[variant]} style={{ marginRight: 8 }} /> : null}
          <Text style={[styles.buttonText, { fontSize: fontSizes[size], color: textColors[variant] }]}>{title}</Text>
          {iconRight ? (
            <Ionicons name={iconRight} size={fontSizes[size] + 3} color={textColors[variant]} style={{ marginLeft: 8 }} />
          ) : null}
        </>
      )}
    </View>
  );

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={title}
      style={[fullWidth ? { width: '100%' } : null, style]}
    >
      <View
        style={[
          styles.button,
          {
            height: heights[size],
            borderRadius: radii.lg,
            backgroundColor:
              variant === 'outline' || variant === 'ghost' ? 'transparent' : variant === 'white' ? colors.white : variant === 'danger' ? colors.dangerTint : 'transparent',
            borderWidth: variant === 'outline' ? 1.5 : variant === 'danger' ? 1 : 0,
            borderColor: variant === 'outline' ? 'rgba(75,12,145,0.35)' : variant === 'danger' ? 'rgba(200,55,74,0.28)' : 'transparent',
          },
          !isGradient && variant !== 'white' ? { paddingHorizontal: spacing.xl } : null,
          variant === 'primary' ? shadows.gold : variant === 'purple' ? shadows.card : null,
        ]}
      >
        {isGradient ? (
          <LinearGradient colors={gradientColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}>
            <View style={styles.buttonInner}>{content}</View>
          </LinearGradient>
        ) : (
          content
        )}
      </View>
    </PressableScale>
  );
}

export function Surface({
  children,
  style,
  padded = true,
  bordered = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  bordered?: boolean;
}) {
  return (
    <View
      style={[
        styles.surface,
        padded ? { padding: spacing.lg } : null,
        bordered ? { borderWidth: 1, borderColor: colors.line } : null,
        shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export type BadgeTone = 'gold' | 'blue' | 'green' | 'red' | 'neutral' | 'purple';

const badgeColors: Record<BadgeTone, { bg: string; fg: string; dot: string }> = {
  gold: { bg: colors.goldTint, fg: colors.warning, dot: colors.goldDeep },
  blue: { bg: colors.infoTint, fg: colors.blue, dot: colors.blue },
  green: { bg: colors.successTint, fg: colors.success, dot: colors.success },
  red: { bg: colors.dangerTint, fg: colors.danger, dot: colors.danger },
  neutral: { bg: colors.surfaceAlt, fg: colors.inkSoft, dot: colors.muted },
  purple: { bg: colors.purpleTint, fg: colors.purple, dot: colors.purple },
};

export function Badge({ label, tone = 'neutral', icon, style }: { label: string; tone?: BadgeTone; icon?: React.ComponentProps<typeof Ionicons>['name']; style?: StyleProp<ViewStyle> }) {
  const palette = badgeColors[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }, style]}>
      {icon ? <Ionicons name={icon} size={11} color={palette.fg} style={{ marginRight: 4 }} /> : <View style={[styles.badgeDot, { backgroundColor: palette.dot }]} />}
      <Text style={[styles.badgeText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

const avatarGradients = [gradients.purpleLift, gradients.gold, gradients.blue, gradients.misc];

export function Avatar({ name, size = 44, style }: { name: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  const gradient = avatarGradients[name.length % avatarGradients.length];
  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' },
        style,
      ]}
    >
      <Text style={{ color: colors.white, fontFamily: 'Inter_700Bold', fontSize: size * 0.34, letterSpacing: 0.2 }}>{letters}</Text>
    </LinearGradient>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  subtitle,
  light = false,
  style,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  light?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionTitle, { color: light ? colors.white : colors.ink }]}>{title}</Text>
        {subtitle ? <Text style={[styles.sectionSubtitle, { color: light ? 'rgba(255,255,255,0.62)' : colors.muted }]}>{subtitle}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text style={[styles.sectionAction, { color: light ? colors.gold : colors.purple }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function StepProgress({ current, labels }: { current: number; labels: readonly string[] }) {
  return (
    <View style={styles.steps}>
      {labels.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        const active = step === current;
        return (
          <View key={label} style={styles.step}>
            <View style={styles.stepRow}>
              <View style={[styles.stepDot, done && styles.stepDotDone, active && styles.stepDotActive]}>
                {done ? (
                  <Ionicons name="checkmark" size={12} color={colors.white} />
                ) : (
                  <Text style={[styles.stepNum, active && { color: colors.white }]}>{step}</Text>
                )}
              </View>
              {index < labels.length - 1 ? <View style={[styles.stepLine, done && styles.stepLineDone]} /> : null}
            </View>
            <Text style={[styles.stepLabel, (active || done) && styles.stepLabelActive]} numberOfLines={1}>
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function EmptyState({
  icon = 'mail-open-outline',
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={colors.purple} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} size="md" fullWidth={false} style={{ marginTop: spacing.lg, paddingHorizontal: 4 }} /> : null}
    </View>
  );
}

export function InfoBanner({
  title,
  body,
  icon = 'information-circle',
  tone = 'purple',
  style,
}: {
  title: string;
  body?: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  tone?: 'purple' | 'gold' | 'blue' | 'danger';
  style?: StyleProp<ViewStyle>;
}) {
  const palette = {
    purple: { bg: colors.purpleTint, fg: colors.purple },
    gold: { bg: colors.goldTint, fg: colors.warning },
    blue: { bg: colors.infoTint, fg: colors.blue },
    danger: { bg: colors.dangerTint, fg: colors.danger },
  }[tone];
  return (
    <View style={[styles.infoBanner, { backgroundColor: palette.bg }, style]}>
      <Ionicons name={icon} size={19} color={palette.fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.infoTitle, { color: palette.fg }]}>{title}</Text>
        {body ? <Text style={[styles.infoBody, { color: palette.fg }]}>{body}</Text> : null}
      </View>
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: colors.line, width: '100%' }, style]} />;
}

export function ScreenTitle({ eyebrow, title, body, style }: { eyebrow?: string; title: string; body?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginBottom: spacing.xl }, style]}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.pageTitle}>{title}</Text>
      {body ? <Text style={styles.pageBody}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { justifyContent: 'center', alignItems: 'stretch', overflow: 'hidden' },
  buttonInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flex: 1 },
  buttonText: { fontFamily: 'Inter_700Bold', letterSpacing: -0.1 },
  surface: { backgroundColor: colors.surface, borderRadius: radii.xl },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 5 },
  badgeDot: { width: 5, height: 5, borderRadius: 3, marginRight: 5 },
  badgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 10.5, letterSpacing: 0.15 },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: spacing.md },
  sectionTitle: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 22, letterSpacing: -0.4 },
  sectionSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 12.5, marginTop: 3 },
  sectionAction: { fontFamily: 'Inter_700Bold', fontSize: 12.5 },
  steps: { flexDirection: 'row', marginBottom: spacing.xl },
  step: { flex: 1 },
  stepRow: { flexDirection: 'row', alignItems: 'center' },
  stepDot: {
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  stepDotActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  stepDotDone: { backgroundColor: colors.goldDeep, borderColor: colors.goldDeep },
  stepNum: { fontFamily: 'Inter_700Bold', fontSize: 10.5, color: colors.muted },
  stepLine: { flex: 1, height: 2, backgroundColor: colors.line, marginHorizontal: 4 },
  stepLineDone: { backgroundColor: colors.gold },
  stepLabel: { fontFamily: 'Inter_500Medium', fontSize: 10, color: colors.mutedLight, marginTop: 6 },
  stepLabelActive: { color: colors.ink },
  empty: { alignItems: 'center', paddingVertical: spacing.huge, paddingHorizontal: spacing.xxl },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: colors.purpleTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 21, color: colors.ink, textAlign: 'center' },
  emptyBody: { fontFamily: 'Inter_400Regular', fontSize: 13.5, lineHeight: 21, color: colors.muted, textAlign: 'center', marginTop: 6, maxWidth: 290 },
  infoBanner: { flexDirection: 'row', gap: 10, borderRadius: radii.lg, padding: spacing.md },
  infoTitle: { fontFamily: 'Inter_700Bold', fontSize: 12.5, lineHeight: 17 },
  infoBody: { fontFamily: 'Inter_400Regular', fontSize: 11.5, lineHeight: 17, marginTop: 2, opacity: 0.9 },
  eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 10.5, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.goldDeep, marginBottom: spacing.sm },
  pageTitle: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 32, lineHeight: 38, letterSpacing: -0.6, color: colors.ink },
  pageBody: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, color: colors.muted, marginTop: spacing.sm },
});

export const textStyleBase: TextStyle = {};
