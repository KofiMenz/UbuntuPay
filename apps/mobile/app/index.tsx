import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark, Wordmark } from '@/components/Logo';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, gradients, spacing } from '@/theme';

export default function SplashGateway() {
  const { user, onboarded } = useApp();
  const insets = useSafeAreaInsets();
  const [logoScale] = useState(() => new Animated.Value(0.82));
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [copyOpacity] = useState(() => new Animated.Value(0));
  const [copyShift] = useState(() => new Animated.Value(16));
  const [lineWidth] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, useNativeDriver: true, speed: 8, bounciness: 5 }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 520, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(copyOpacity, { toValue: 1, duration: 480, useNativeDriver: true }),
        Animated.timing(copyShift, { toValue: 0, duration: 520, useNativeDriver: true }),
      ]),
      Animated.timing(lineWidth, { toValue: 1, duration: 700, useNativeDriver: false }),
    ]).start();

    const timer = setTimeout(() => {
      if (!onboarded) router.replace('/onboarding');
      else if (user) router.replace('/(tabs)');
      else router.replace('/auth/welcome');
    }, 2350);
    return () => clearTimeout(timer);
  }, [copyOpacity, copyShift, lineWidth, logoOpacity, logoScale, onboarded, user]);

  return (
    <LinearGradient colors={gradients.splash} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.root}>
      <StatusBar style="light" />
      <View pointerEvents="none" style={styles.goldOrb} />
      <View pointerEvents="none" style={styles.purpleOrb} />
      <View pointerEvents="none" style={[styles.ring, { width: 420, height: 420, borderRadius: 210, top: '23%' }]} />
      <View pointerEvents="none" style={[styles.ring, { width: 300, height: 300, borderRadius: 150, top: '30%' }]} />

      <View style={styles.center}>
        <Animated.View style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}>
          <LogoMark size={104} />
        </Animated.View>
        <Animated.View style={{ alignItems: 'center', opacity: copyOpacity, transform: [{ translateY: copyShift }] }}>
          <Wordmark size={44} light />
          <View style={styles.taglineRow}>
            <View style={styles.taglineLine} />
            <Text style={styles.tagline}>SEND. CELEBRATE. CONNECT.</Text>
            <View style={styles.taglineLine} />
          </View>
          <Text style={styles.intro}>Meaningful words, sent with a gift.</Text>
        </Animated.View>
      </View>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 18) + 8 }]}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: lineWidth.interpolate({ inputRange: [0, 1], outputRange: ['4%', '100%'] }) }]} />
        </View>
        <Text style={styles.owner}>A MindsEYE Cr8tive company</Text>
        <Text style={styles.market}>Made for Ghana · GHS</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  goldOrb: { position: 'absolute', top: -160, right: -120, width: 380, height: 380, borderRadius: 190, backgroundColor: 'rgba(246,185,0,0.16)' },
  purpleOrb: { position: 'absolute', bottom: -170, left: -150, width: 420, height: 420, borderRadius: 210, backgroundColor: 'rgba(108,22,184,0.45)' },
  ring: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', alignSelf: 'center' },
  center: { alignItems: 'center', gap: 22, paddingHorizontal: spacing.xxl },
  taglineRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  taglineLine: { width: 18, height: 1, backgroundColor: 'rgba(246,185,0,0.6)' },
  tagline: { fontFamily: fonts.semibold, fontSize: 9.5, letterSpacing: 2.2, color: colors.gold, textAlign: 'center' },
  intro: { fontFamily: fonts.regular, fontSize: 13, color: 'rgba(255,255,255,0.63)', marginTop: 12, letterSpacing: 0.1 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center', paddingHorizontal: 40 },
  progressTrack: { width: 120, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden', marginBottom: 16 },
  progressFill: { height: 2, backgroundColor: colors.gold, borderRadius: 1 },
  owner: { fontFamily: fonts.medium, fontSize: 9.5, letterSpacing: 1.1, color: 'rgba(255,255,255,0.38)', textTransform: 'uppercase' },
  market: { fontFamily: fonts.regular, fontSize: 9.5, color: 'rgba(255,255,255,0.28)', marginTop: 4 },
});
