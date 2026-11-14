import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LogoLockup } from '@/components/Logo';
import { MessagePreview } from '@/components/MessagePreview';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, gradients, radii, shadows } from '@/theme';

const TRUST = [
  { icon: 'shield-checkmark-outline' as const, label: 'Verified payments' },
  { icon: 'lock-closed-outline' as const, label: 'Encrypted' },
  { icon: 'receipt-outline' as const, label: 'Clear fees' },
];

export default function Welcome() {
  const { user, ready } = useApp();

  useEffect(() => {
    if (ready && user) router.replace('/(tabs)');
  }, [ready, user]);

  return (
    <Screen variant="purple" contentStyle={styles.content}>
      <View style={styles.topRow}>
        <LogoLockup size={40} light />
        <Pressable onPress={() => router.push('/auth/login')} style={styles.signInPill} accessibilityRole="button">
          <Text style={styles.signInText}>Sign in</Text>
        </Pressable>
      </View>

      <View style={styles.hero}>
        <View style={styles.eyebrowRow}>
          <View style={styles.eyebrowLine} />
          <Text style={styles.eyebrow}>A gift of words, made for Ghana</Text>
        </View>
        <Text style={styles.title}>Some words{'\n'}are worth more{'\n'}than money.</Text>
        <Text style={styles.lede}>
          Choose a beautiful message, personalise it, and send it with a Ghana Cedis gift by Mobile Money.
        </Text>
      </View>

      <View style={styles.previewWrap}>
        <MessagePreview
          collectionSlug="gold"
          subject="Happy birthday, Kojo"
          body="Another year of your laughter, your generosity, and that impossible optimism. May this one bring you every good thing you keep giving to others."
          recipientName="Kojo"
          senderName="Ama"
          giftAmountPesewas={20000}
          compact
          style={styles.preview}
        />
        <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.floatingSeal}>
          <Text style={styles.floatingSealLabel}>GIFT</Text>
          <Text style={styles.floatingSealAmount}>GHS 200</Text>
        </LinearGradient>
      </View>

      <View style={styles.trustRow}>
        {TRUST.map((item) => (
          <View key={item.label} style={styles.trustItem}>
            <Ionicons name={item.icon} size={14} color={colors.gold} />
            <Text style={styles.trustText}>{item.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <Button title="Create my account" iconRight="arrow-forward" onPress={() => router.push('/auth/register')} />
        <Pressable onPress={() => router.push('/auth/login')} style={styles.secondary} accessibilityRole="button">
          <Text style={styles.secondaryText}>I already have an account</Text>
        </Pressable>
      </View>

      <Text style={styles.footer}>A MindsEYE Cr8tive company · Accra, Ghana</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  signInPill: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.26)', borderRadius: radii.pill, paddingHorizontal: 16, paddingVertical: 9, backgroundColor: 'rgba(255,255,255,0.08)' },
  signInText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  hero: { marginTop: 44 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  eyebrowLine: { width: 18, height: 1.5, backgroundColor: colors.gold },
  eyebrow: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.7, textTransform: 'uppercase', color: 'rgba(255,255,255,0.65)' },
  title: { fontFamily: fonts.display, fontSize: 44, lineHeight: 48, letterSpacing: -1.3, color: colors.white },
  lede: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 21, color: 'rgba(255,255,255,0.6)', marginTop: 14, maxWidth: 360 },
  previewWrap: { marginTop: 34, marginBottom: 8, paddingRight: 12 },
  preview: { transform: [{ rotate: '-2.5deg' }] },
  floatingSeal: {
    position: 'absolute',
    right: -4,
    bottom: 22,
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.85)',
    transform: [{ rotate: '7deg' }],
    ...shadows.gold,
  },
  floatingSealLabel: { fontFamily: fonts.bold, fontSize: 6.5, letterSpacing: 1.2, color: 'rgba(23,13,39,0.6)' },
  floatingSealAmount: { fontFamily: fonts.extrabold, fontSize: 11.5, color: colors.ink },
  trustRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 26, paddingVertical: 14, paddingHorizontal: 4, borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  trustItem: { alignItems: 'center', gap: 5, flex: 1 },
  trustText: { fontFamily: fonts.medium, fontSize: 8.5, color: 'rgba(255,255,255,0.55)', letterSpacing: 0.2 },
  actions: { marginTop: 28, gap: 4 },
  secondary: { alignItems: 'center', paddingVertical: 15 },
  secondaryText: { fontFamily: fonts.semibold, fontSize: 12.5, color: 'rgba(255,255,255,0.78)' },
  footer: { textAlign: 'center', fontFamily: fonts.regular, fontSize: 9.5, color: 'rgba(255,255,255,0.32)', marginTop: 6 },
});
