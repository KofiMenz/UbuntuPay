import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ImageStyle, StyleProp, StyleSheet, Text, View } from 'react-native';

import { colors, gradients } from '@/theme';

export function LogoMark({ size = 56, style }: { size?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={require('../../assets/splash-icon.png')}
      style={[{ width: size, height: size, borderRadius: size * 0.22 }, style]}
      contentFit="contain"
      accessibilityLabel="UbuntuPay logo"
    />
  );
}

export function Wordmark({ size = 27, light = true, goldPay = true }: { size?: number; light?: boolean; goldPay?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
      <Text
        style={{
          fontFamily: 'DMSerifDisplay_400Regular',
          fontSize: size,
          letterSpacing: -0.8,
          color: light ? colors.white : colors.purple,
        }}
      >
        Ubuntu
      </Text>
      <Text
        style={{
          fontFamily: 'DMSerifDisplay_400Regular',
          fontSize: size,
          letterSpacing: -0.8,
          color: goldPay ? colors.gold : light ? colors.white : colors.purple,
        }}
      >
        Pay
      </Text>
    </View>
  );
}

export function LogoLockup({
  size = 44,
  light = true,
  showTagline = false,
  centered = false,
}: {
  size?: number;
  light?: boolean;
  showTagline?: boolean;
  centered?: boolean;
}) {
  return (
    <View style={[{ alignItems: centered ? 'center' : 'flex-start' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
        <LogoMark size={size} />
        <View>
          <Wordmark size={size * 0.55} light={light} />
          {showTagline ? (
            <Text
              style={{
                fontFamily: 'Inter_600SemiBold',
                fontSize: 7.2,
                letterSpacing: 1.6,
                textTransform: 'uppercase',
                color: light ? 'rgba(255,255,255,0.55)' : colors.muted,
                marginTop: 2,
              }}
            >
              Send · Celebrate · Connect
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export function GoldSpark({ size = 18, color = colors.gold }: { size?: number; color?: string }) {
  return <Text style={{ fontSize: size, color, lineHeight: size + 2 }}>✦</Text>;
}

export function BrandDivider({ label }: { label?: string }) {
  return (
    <View style={styles.divider}>
      <LinearGradient colors={['rgba(75,12,145,0.02)', 'rgba(75,12,145,0.18)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.line} />
      {label ? <Text style={styles.dividerLabel}>{label}</Text> : <View style={styles.dot} />}
      <LinearGradient colors={['rgba(75,12,145,0.18)', 'rgba(75,12,145,0.02)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { height: 1, flex: 1 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.gold },
  dividerLabel: { fontFamily: 'Inter_500Medium', fontSize: 10.5, letterSpacing: 0.4, color: colors.muted },
});

export const brandGradient = gradients.purple;
