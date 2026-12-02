import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useRef, useState } from 'react';
import { Dimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoLockup, LogoMark } from '@/components/Logo';
import { Button } from '@/components/ui';
import { useApp } from '@/store/AppProvider';
import { collectionGradients, colors, fonts, radii, shadows } from '@/theme';

const { width } = Dimensions.get('window');

const slides = [
  {
    eyebrow: 'Words that stay',
    title: 'Send more\nthan money.',
    body: 'Pair a heartfelt message with a Ghana Cedis gift. One thoughtful moment, delivered in minutes.',
  },
  {
    eyebrow: 'A collection for every moment',
    title: 'Six moods.\nCountless words.',
    body: 'Gold celebrations, silver gratitude, blue encouragement, yellow joy, tender support and inspirational words of faith.',
  },
  {
    eyebrow: 'Safe, transparent, tracked',
    title: 'Every fee clear.\nEvery step traced.',
    body: 'Pay securely with MTN MoMo, Telecel Cash or AT Money. Follow your message from payment to delivery.',
  },
] as const;

export default function Onboarding() {
  const { completeOnboarding } = useApp();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const finish = async () => {
    await completeOnboarding();
    router.replace('/auth/welcome');
  };

  const next = () => {
    if (index < slides.length - 1) {
      scrollRef.current?.scrollTo({ x: width * (index + 1), animated: true });
      setIndex(index + 1);
    } else {
      void finish();
    }
  };

  return (
    <LinearGradient colors={['#1A0436', '#2A0756', '#4B0C91']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.root}>
      <StatusBar style="light" />
      <View pointerEvents="none" style={styles.glow} />
      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
        <LogoLockup size={38} light showTagline={false} />
        <Pressable onPress={finish} hitSlop={10} accessibilityRole="button">
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / width))}
        style={{ flex: 1 }}
      >
        {slides.map((slide, slideIndex) => (
          <View key={slide.title} style={[styles.slide, { width }]}>
            <View style={styles.art}>{slideIndex === 0 ? <MessageArt /> : slideIndex === 1 ? <CollectionsArt /> : <DeliveryArt />}</View>
            <View style={styles.copy}>
              <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
              <Text style={styles.title}>{slide.title}</Text>
              <Text style={styles.body}>{slide.body}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 16) + 18 }]}>
        <View style={styles.dots}>
          {slides.map((slide, dotIndex) => (
            <View key={slide.title} style={[styles.dot, dotIndex === index && styles.dotActive]} />
          ))}
        </View>
        <Button
          title={index === slides.length - 1 ? 'Create my account' : 'Continue'}
          onPress={next}
          iconRight="arrow-forward"
        />
        <Pressable onPress={finish} style={styles.signIn} accessibilityRole="button">
          <Text style={styles.signInText}>I already have an account</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

function MessageArt() {
  return (
    <View style={styles.artWrap}>
      <View style={styles.artRing} />
      <View style={styles.cardBack}>
        <Text style={styles.cardBackLabel}>GOLD COLLECTION</Text>
      </View>
      <View style={styles.cardFront}>
        <View style={styles.cardTop}>
          <LogoMark size={26} />
          <View style={styles.cardChip}>
            <Text style={styles.cardChipText}>BIRTHDAY</Text>
          </View>
        </View>
        <Text style={styles.cardKicker}>A message for</Text>
        <Text style={styles.cardName}>Kojo</Text>
        <View style={styles.cardRule} />
        <View style={styles.textLineWide} />
        <View style={styles.textLine} />
        <View style={styles.textLineShort} />
        <View style={styles.cardFooter}>
          <Text style={styles.cardVia}>SENT WITH UBUNTUPAY</Text>
          <View style={styles.seal}>
            <Text style={styles.sealLabel}>GIFT</Text>
            <Text style={styles.sealAmount}>GHS 200</Text>
          </View>
        </View>
      </View>
      <View style={styles.floatPill}>
        <Ionicons name="heart" size={13} color={colors.goldDeep} />
        <Text style={styles.floatPillText}>Delivered with love</Text>
      </View>
      <View style={styles.floatSpark}>
        <Ionicons name="sparkles" size={21} color={colors.gold} />
      </View>
    </View>
  );
}

function CollectionsArt() {
  const items = [
    { label: 'G', slug: 'gold' as const, x: -74, y: -44 },
    { label: 'S', slug: 'silver' as const, x: 62, y: -56 },
    { label: 'B', slug: 'blue' as const, x: -88, y: 48 },
    { label: 'Y', slug: 'yellow' as const, x: 80, y: 42 },
    { label: 'M', slug: 'miscellaneous' as const, x: -4, y: 96 },
  ];
  return (
    <View style={styles.artWrap}>
      <View style={styles.orbitBig} />
      <View style={styles.centreMark}>
        <LogoMark size={82} />
      </View>
      {items.map((item) => (
        <LinearGradient
          key={item.slug}
          colors={collectionGradients[item.slug]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.medallion, { transform: [{ translateX: item.x }, { translateY: item.y }] }]}
        >
          <Text style={styles.medallionLetter}>{item.label}</Text>
        </LinearGradient>
      ))}
      <View style={[styles.medallionLabel, { transform: [{ translateX: -74 }, { translateY: 4 }] }]}>
        <Text style={styles.medallionLabelText}>Gold</Text>
      </View>
      <View style={[styles.medallionLabel, { transform: [{ translateX: 80 }, { translateY: 88 }] }]}>
        <Text style={styles.medallionLabelText}>Yellow</Text>
      </View>
    </View>
  );
}

function DeliveryArt() {
  return (
    <View style={styles.artWrap}>
      <View style={styles.deliveryCard}>
        <View style={styles.deliveryHeader}>
          <View style={styles.deliveryIcon}>
            <Ionicons name="shield-checkmark" size={19} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.deliveryTitle}>Secure delivery</Text>
            <Text style={styles.deliveryRef}>UBPD-9F3K2A</Text>
          </View>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>TRACKED</Text>
          </View>
        </View>
        <DeliveryRow icon="checkmark" label="Payment confirmed" time="12:04" done />
        <DeliveryRow icon="checkmark" label="Message sent" time="12:05" done />
        <DeliveryRow icon="checkmark" label="Delivered" time="12:05" done last />
        <View style={styles.networks}>
          {[
            { label: 'MTN MoMo', color: '#F6B900' },
            { label: 'Telecel Cash', color: '#C8374A' },
            { label: 'AT Money', color: '#1769E8' },
          ].map((network) => (
            <View key={network.label} style={styles.networkChip}>
              <View style={[styles.networkDot, { backgroundColor: network.color }]} />
              <Text style={styles.networkText}>{network.label}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.secureBadge}>
        <Ionicons name="lock-closed" size={12} color={colors.success} />
        <Text style={styles.secureText}>Server-verified payments</Text>
      </View>
    </View>
  );
}

function DeliveryRow({ icon, label, time, done, last }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; time: string; done?: boolean; last?: boolean }) {
  return (
    <View style={styles.deliveryRow}>
      <View style={styles.timelineCol}>
        <View style={[styles.deliveryCheck, done && styles.deliveryCheckDone]}>
          <Ionicons name={icon} size={11} color={colors.white} />
        </View>
        {!last ? <View style={styles.timelineLine} /> : null}
      </View>
      <Text style={styles.deliveryLabel}>{label}</Text>
      <Text style={styles.deliveryTime}>{time}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  glow: { position: 'absolute', top: -120, right: -100, width: 340, height: 340, borderRadius: 170, backgroundColor: 'rgba(246,185,0,0.09)' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24 },
  skip: { fontFamily: fonts.semibold, fontSize: 12.5, color: 'rgba(255,255,255,0.62)' },
  slide: { flex: 1, paddingHorizontal: 26 },
  art: { height: 320, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  copy: { paddingTop: 4 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 9.5, letterSpacing: 2, textTransform: 'uppercase', color: colors.gold, marginBottom: 10 },
  title: { fontFamily: fonts.display, fontSize: 37, lineHeight: 42, letterSpacing: -0.9, color: colors.white },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: 'rgba(255,255,255,0.62)', marginTop: 12, maxWidth: 350 },
  bottom: { paddingHorizontal: 26 },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 20 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.24)' },
  dotActive: { width: 22, backgroundColor: colors.gold },
  signIn: { alignItems: 'center', paddingTop: 14 },
  signInText: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(255,255,255,0.55)' },

  artWrap: { width: 300, height: 290, alignItems: 'center', justifyContent: 'center' },
  artRing: { position: 'absolute', width: 280, height: 280, borderRadius: 140, borderWidth: 1, borderColor: 'rgba(246,185,0,0.22)' },
  cardBack: { position: 'absolute', width: 218, height: 232, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', transform: [{ rotate: '-8deg' }, { translateX: -10 }, { translateY: -2 }], alignItems: 'flex-end', padding: 16 },
  cardBackLabel: { fontFamily: fonts.semibold, fontSize: 7.5, letterSpacing: 1.2, color: 'rgba(255,255,255,0.35)' },
  cardFront: { width: 218, height: 240, borderRadius: 22, backgroundColor: '#FFFDF8', padding: 16, transform: [{ rotate: '3deg' }, { translateX: 8 }], ...shadows.lifted },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardChip: { borderWidth: 1, borderColor: colors.line, borderRadius: radii.pill, paddingHorizontal: 7, paddingVertical: 3 },
  cardChipText: { fontFamily: fonts.bold, fontSize: 6.5, letterSpacing: 1, color: colors.warning },
  cardKicker: { fontFamily: fonts.medium, fontSize: 7.5, letterSpacing: 1.1, textTransform: 'uppercase', color: colors.muted, marginTop: 12 },
  cardName: { fontFamily: fonts.display, fontSize: 27, color: colors.ink, marginTop: 1 },
  cardRule: { height: 1, backgroundColor: colors.line, marginVertical: 10 },
  textLineWide: { height: 5, width: '88%', borderRadius: 3, backgroundColor: '#E9E3F0', marginBottom: 6 },
  textLine: { height: 5, width: '72%', borderRadius: 3, backgroundColor: '#E9E3F0', marginBottom: 6 },
  textLineShort: { height: 5, width: '48%', borderRadius: 3, backgroundColor: '#E9E3F0' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' },
  cardVia: { fontFamily: fonts.bold, fontSize: 5.5, letterSpacing: 1, color: colors.purple },
  seal: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  sealLabel: { fontFamily: fonts.bold, fontSize: 5.5, letterSpacing: 0.9, color: 'rgba(23,13,39,0.6)' },
  sealAmount: { fontFamily: fonts.extrabold, fontSize: 8.5, color: colors.ink },
  floatPill: { position: 'absolute', bottom: 12, right: -2, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.white, borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 7, ...shadows.card },
  floatPillText: { fontFamily: fonts.semibold, fontSize: 8.5, color: colors.inkSoft },
  floatSpark: { position: 'absolute', top: 22, right: 12 },

  orbitBig: { position: 'absolute', width: 250, height: 250, borderRadius: 125, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  centreMark: { width: 96, height: 96, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  medallion: { position: 'absolute', width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', ...shadows.card },
  medallionLetter: { fontFamily: fonts.display, fontSize: 26, color: colors.white },
  medallionLabel: { position: 'absolute', top: 145, backgroundColor: 'rgba(10,3,22,0.5)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  medallionLabelText: { fontFamily: fonts.medium, fontSize: 7, letterSpacing: 0.6, color: 'rgba(255,255,255,0.6)' },

  deliveryCard: { width: 292, borderRadius: 24, backgroundColor: colors.white, padding: 16, ...shadows.lifted },
  deliveryHeader: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 14 },
  deliveryIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  deliveryTitle: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink },
  deliveryRef: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.muted, marginTop: 1 },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.successTint, paddingHorizontal: 7, paddingVertical: 4, borderRadius: radii.pill },
  liveDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.success },
  liveText: { fontFamily: fonts.bold, fontSize: 6.5, letterSpacing: 0.8, color: colors.success },
  deliveryRow: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 38 },
  timelineCol: { alignItems: 'center', width: 22, marginRight: 8 },
  deliveryCheck: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  deliveryCheckDone: { backgroundColor: colors.success },
  timelineLine: { width: 1.5, flex: 1, backgroundColor: colors.successTint, marginVertical: 2 },
  deliveryLabel: { flex: 1, fontFamily: fonts.medium, fontSize: 10.5, color: colors.inkSoft, paddingTop: 2 },
  deliveryTime: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight, paddingTop: 3 },
  networks: { flexDirection: 'row', gap: 5, marginTop: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line },
  networkChip: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.canvas, paddingHorizontal: 5, paddingVertical: 5, borderRadius: 7 },
  networkDot: { width: 5, height: 5, borderRadius: 3 },
  networkText: { fontFamily: fonts.medium, fontSize: 6.4, color: colors.inkSoft },
  secureBadge: { position: 'absolute', bottom: 8, right: -6, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.white, borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 6, ...shadows.card },
  secureText: { fontFamily: fonts.semibold, fontSize: 8, color: colors.inkSoft },
});
