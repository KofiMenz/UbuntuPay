import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';

import { CollectionCard, MessageCard, MiniTemplate } from '@/components/Cards';
import { IconButton, Screen } from '@/components/Screen';
import { Avatar, Button, EmptyState, SectionHeader, Surface } from '@/components/ui';
import { firstName, formatGHSShort, timeAgo } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, gradients, layout, radii, shadows } from '@/theme';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const FEATURED_SLUGS = ['gold-birthday-radiance', 'blue-congratulations-excellence', 'silver-thank-you-heart', 'misc-love-always'];

export default function Home() {
  const { user, data, unreadCount, isDemo, paymentsSimulated, templates, collections } = useApp();
  const featured = useMemo(
    () => FEATURED_SLUGS.flatMap((slug) => {
      const match = templates.find((template) => template.slug === slug);
      return match ? [match] : [];
    }).slice(0, 5),
    [templates],
  );

  const recent = useMemo(
    () =>
      [...data.messages]
        .filter((message) => message.status !== 'DRAFT')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 3),
    [data.messages],
  );

  const delivered = data.messages.filter((message) => message.status === 'DELIVERED').length;
  const gifted = data.messages
    .filter((message) => ['PAYMENT_CONFIRMED', 'PROCESSING', 'SENT', 'DELIVERED'].includes(message.status))
    .reduce((sum, message) => sum + message.giftAmountPesewas, 0);
  const awaiting = data.messages.filter((message) => message.status === 'AWAITING_PAYMENT').length;

  const heroSlides = useMemo(() => {
    const personalStats = [
      { value: String(delivered), label: 'DELIVERED' },
      { value: formatGHSShort(gifted), label: 'GIFTED' },
      ...(awaiting > 0 ? [{ value: String(awaiting), label: 'TO PAY' }] : []),
    ];
    return [
      {
        key: 'gold',
        pill: 'THE UBUNTUPAY WAY',
        title: 'Words wrapped\nin gold.',
        body: 'Choose a message, add a gift, and make someone’s ordinary day unforgettable.',
        cta: 'Send a message',
        onPress: () => router.push('/templates?mode=send'),
        stats: personalStats,
      },
      {
        key: 'moments',
        pill: 'MADE FOR MOMENTS',
        title: 'Send more\nthan money.',
        body: 'Pair a heartfelt message with a Ghana Cedis gift. One thoughtful moment, delivered in minutes.',
        cta: 'Explore collections',
        onPress: () => router.push('/(tabs)/collections'),
        stats: [
          { value: String(templates.length), label: 'DESIGNS' },
          { value: String(collections.length), label: 'MOODS' },
        ],
      },
      {
        key: 'tracked',
        pill: 'SAFE, TRANSPARENT, TRACKED',
        title: 'Every fee clear.\nEvery step traced.',
        body: 'Pay with MTN MoMo, Telecel Cash or AT Money. Follow your message from payment to delivery.',
        cta: 'Browse the library',
        onPress: () => router.push('/templates'),
        stats: [
          { value: 'MTN', label: 'MOBILE MONEY' },
          { value: 'Telecel', label: 'CASH' },
          { value: 'AT', label: 'MONEY' },
        ],
      },
    ];
  }, [awaiting, collections.length, delivered, gifted, templates.length]);

  const { width: windowWidth } = useWindowDimensions();
  const heroWidth = Math.max(260, Math.min(windowWidth, layout.maxWidth) - layout.screenPadding * 2);
  const heroScrollRef = useRef<ScrollViewInstance>(null);
  const heroIndexRef = useRef(0);
  const [heroIndex, setHeroIndex] = useState(0);

  const goToHero = (index: number) => {
    heroIndexRef.current = index;
    setHeroIndex(index);
    heroScrollRef.current?.scrollTo({ x: index * heroWidth, y: 0, animated: true });
  };

  useEffect(() => {
    heroScrollRef.current?.scrollTo({ x: heroIndexRef.current * heroWidth, y: 0, animated: false });
    const timer = setInterval(() => {
      const next = (heroIndexRef.current + 1) % heroSlides.length;
      heroIndexRef.current = next;
      setHeroIndex(next);
      heroScrollRef.current?.scrollTo({ x: next * heroWidth, y: 0, animated: true });
    }, 5000);
    return () => clearInterval(timer);
  }, [heroSlides.length, heroWidth]);

  const onHeroScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / heroWidth);
    if (index !== heroIndexRef.current && index >= 0 && index < heroSlides.length) {
      heroIndexRef.current = index;
      setHeroIndex(index);
    }
  };

  return (
    <Screen tab>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>{greeting()}</Text>
          <Text style={styles.name} numberOfLines={1}>{firstName(user?.fullName ?? 'Friend')}</Text>
        </View>
        <IconButton icon="notifications-outline" onPress={() => router.push('/notifications')} accessibilityLabel="Notifications" badge={unreadCount} />
        <Pressable onPress={() => router.push('/(tabs)/profile')} style={{ marginLeft: 9 }} accessibilityLabel="Open profile">
          <Avatar name={user?.fullName ?? 'Ubuntu Pay'} size={42} />
        </Pressable>
      </View>

      {isDemo || paymentsSimulated ? (
        <Pressable onPress={() => router.push('/settings')} style={styles.demoStrip} accessibilityRole="button">
          <View style={styles.demoDot} />
          <Text style={styles.demoStripText}>
            {isDemo ? 'Demo workspace · payments are simulations' : 'Simulation mode · no real payments move'}
          </Text>
          <Ionicons name="chevron-forward" size={12} color={colors.warning} />
        </Pressable>
      ) : null}

      <View style={styles.heroSection}>
        <ScrollView
          ref={heroScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          pagingEnabled
          snapToInterval={heroWidth}
          decelerationRate="fast"
          onScroll={onHeroScroll}
          scrollEventThrottle={16}
          style={{ width: heroWidth }}
        >
          {heroSlides.map((slide) => (
            <View key={slide.key} style={{ width: heroWidth }}>
              <LinearGradient colors={gradients.purpleLift} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
                <View pointerEvents="none" style={styles.heroGlow} />
                <View pointerEvents="none" style={styles.heroRing} />
                <View pointerEvents="none" style={styles.heroRingSmall} />
                <View style={styles.heroTop}>
                  <View style={styles.heroPill}>
                    <Ionicons name="sparkles" size={10} color={colors.gold} />
                    <Text style={styles.heroPillText}>{slide.pill}</Text>
                  </View>
                  <View style={styles.heroSeal}>
                    <Text style={styles.heroSealText}>GHS</Text>
                  </View>
                </View>
                <Text style={styles.heroTitle}>{slide.title}</Text>
                <Text style={styles.heroBody}>{slide.body}</Text>
                <View style={styles.heroActions}>
                  <Button title={slide.cta} iconRight="arrow-forward" size="md" onPress={slide.onPress} fullWidth={false} style={{ paddingHorizontal: 4 }} />
                </View>
                <View style={styles.heroStats}>
                  {slide.stats.map((stat, index) => (
                    <React.Fragment key={stat.label}>
                      {index > 0 ? <View style={styles.heroStatDivider} /> : null}
                      <View>
                        <Text style={styles.heroStatValue}>{stat.value}</Text>
                        <Text style={styles.heroStatLabel}>{stat.label}</Text>
                      </View>
                    </React.Fragment>
                  ))}
                </View>
              </LinearGradient>
            </View>
          ))}
        </ScrollView>
        <View style={styles.heroDots}>
          {heroSlides.map((slide, index) => (
            <Pressable
              key={slide.key}
              onPress={() => goToHero(index)}
              accessibilityRole="button"
              accessibilityLabel={`Hero slide ${index + 1}`}
              hitSlop={6}
              style={[styles.heroDot, index === heroIndex && styles.heroDotActive]}
            />
          ))}
        </View>
      </View>

      <View style={styles.collectionSection}>
        <SectionHeader title="Collections" actionLabel="See all" onAction={() => router.push('/(tabs)/collections')} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={268}
          decelerationRate="fast"
          contentContainerStyle={styles.collectionSlider}
          style={styles.collectionSliderBleed}
        >
          {collections.map((collection) => (
            <CollectionCard
              key={collection.slug}
              collection={collection}
              compact
              onPress={() => router.push(`/collections/${collection.slug}`)}
            />
          ))}
        </ScrollView>
      </View>

      <View style={styles.quickRow}>
        <QuickAction icon="grid-outline" label="Collections" hint={`${collections.length} moods`} onPress={() => router.push('/(tabs)/collections')} />
        <QuickAction icon="book-outline" label="Templates" hint={`${templates.length} designs`} onPress={() => router.push('/templates')} />
        <QuickAction icon="people-outline" label="Recipients" hint="Your circle" onPress={() => router.push('/recipients')} />
      </View>

      <View style={{ marginTop: 26 }}>
        <SectionHeader title="Recent messages" actionLabel="See all" onAction={() => router.push('/(tabs)/messages')} />
        {recent.length > 0 ? (
          <View style={{ gap: 10 }}>
            {recent.map((message) => (
              <MessageCard key={message.id} message={message} onPress={() => router.push(`/message/${message.id}`)} />
            ))}
          </View>
        ) : (
          <Surface>
            <EmptyState
              icon="mail-open-outline"
              title="Your first message awaits"
              body="Pick a collection and send words that linger long after the gift is spent."
              actionLabel="Browse templates"
              onAction={() => router.push('/templates')}
            />
          </Surface>
        )}
      </View>

      <View style={{ marginTop: 28 }}>
        <SectionHeader title="Choose a feeling" subtitle={`${collections.length} collections, one thoughtful gesture.`} actionLabel="View all" onAction={() => router.push('/(tabs)/collections')} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.bleedContent} snapToInterval={266} decelerationRate="fast">
        {collections.map((collection) => (
          <CollectionCard key={collection.slug} collection={collection} compact onPress={() => router.push(`/collections/${collection.slug}`)} />
        ))}
      </ScrollView>

      <View style={{ marginTop: 28 }}>
        <SectionHeader title="Handpicked words" subtitle="Selected by our editorial circle." actionLabel="Library" onAction={() => router.push('/templates')} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.bleedContentSmall}>
        {featured.map((template) => (
          <MiniTemplate key={template.id} template={template} onPress={() => router.push(`/template/${template.id}`)} />
        ))}
      </ScrollView>

      <Surface style={styles.supportCard} padded={false}>
        <LinearGradient colors={gradients.goldSoft} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.supportInner}>
          <View style={styles.supportIcon}>
            <Ionicons name="chatbubbles-outline" size={21} color={colors.purple} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.supportTitle}>Need a hand?</Text>
            <Text style={styles.supportBody}>Our Accra support team replies in minutes, 7 days a week.</Text>
          </View>
          <Pressable onPress={() => router.push('/support')} style={styles.supportButton} accessibilityRole="button">
            <Ionicons name="arrow-forward" size={16} color={colors.ink} />
          </Pressable>
        </LinearGradient>
      </Surface>

      {recent[0] ? (
        <Text style={styles.lastUpdate}>Last activity {timeAgo(recent[0].createdAt)}</Text>
      ) : null}
    </Screen>
  );
}

function QuickAction({ icon, label, hint, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; hint: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.quick, pressed && { opacity: 0.85 }]} accessibilityRole="button">
      <View style={styles.quickIcon}>
        <Ionicons name={icon} size={18} color={colors.purple} />
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
      <Text style={styles.quickHint}>{hint}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 4, marginBottom: 14 },
  greeting: { fontFamily: 'Tahoma', fontSize: 11.5, color: colors.muted, letterSpacing: 1, textTransform: 'uppercase' },
  name: { fontFamily: 'Tahoma', fontSize: 26, letterSpacing: -0.5, color: colors.ink, marginTop: 2 },
  demoStrip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.goldTint, borderRadius: radii.md, paddingHorizontal: 11, paddingVertical: 8, marginBottom: 13 },
  demoDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.goldDeep },
  demoStripText: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 9.5, color: colors.warning },
  heroSection: { marginTop: 2 },
  hero: { borderRadius: radii.xxl, padding: 20, overflow: 'hidden', minHeight: 360, ...shadows.lifted },
  heroGlow: { position: 'absolute', right: -70, top: -80, width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(246,185,0,0.16)' },
  heroRing: { position: 'absolute', right: -30, bottom: -100, width: 230, height: 230, borderRadius: 115, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  heroRingSmall: { position: 'absolute', right: 30, bottom: -54, width: 140, height: 140, borderRadius: 70, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.pill },
  heroPillText: { fontFamily: 'Inter_700Bold', fontSize: 7, letterSpacing: 1.1, color: 'rgba(255,255,255,0.72)' },
  heroSeal: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  heroSealText: { fontFamily: 'Inter_800ExtraBold', fontSize: 8, color: colors.ink, letterSpacing: 0.4 },
  heroTitle: { fontFamily: 'Inter_700Bold', fontSize: 33, lineHeight: 37, letterSpacing: -0.8, color: colors.white, marginTop: 18 },
  heroBody: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 19, color: 'rgba(255,255,255,0.62)', marginTop: 8, maxWidth: 270 },
  heroActions: { marginTop: 16, marginBottom: 16, flexDirection: 'row' },
  heroStats: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 'auto', paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
  heroStatValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 17, color: colors.white, letterSpacing: -0.3 },
  heroStatLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 7, letterSpacing: 1.2, color: 'rgba(255,255,255,0.45)', marginTop: 2 },
  heroStatDivider: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.14)' },
  heroDots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10 },
  heroDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(10,20,50,0.16)' },
  heroDotActive: { width: 18, backgroundColor: colors.goldDeep },
  quickRow: { flexDirection: 'row', gap: 9, marginTop: 14 },
  collectionSection: { marginTop: 24 },
  collectionSliderBleed: { marginHorizontal: -layout.screenPadding },
  collectionSlider: { gap: 12, paddingHorizontal: layout.screenPadding, paddingVertical: 2 },
  quick: { flex: 1, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, paddingVertical: 13, paddingHorizontal: 10, alignItems: 'flex-start', ...shadows.card },
  quickIcon: { width: 33, height: 33, borderRadius: 11, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center', marginBottom: 9 },
  quickLabel: { fontFamily: 'Inter_700Bold', fontSize: 11.5, color: colors.ink },
  quickHint: { fontFamily: 'Inter_500Medium', fontSize: 8.5, color: colors.mutedLight, marginTop: 2 },
  bleed: { marginHorizontal: -layout.screenPadding },
  bleedContent: { paddingHorizontal: layout.screenPadding, gap: 12, paddingVertical: 2 },
  bleedContentSmall: { paddingHorizontal: layout.screenPadding, gap: 10, paddingVertical: 2 },
  supportCard: { marginTop: 26, borderRadius: radii.xl, overflow: 'hidden' },
  supportInner: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 14, borderWidth: 1, borderColor: 'rgba(246,185,0,0.18)', borderRadius: radii.xl },
  supportIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  supportTitle: { fontFamily: 'Inter_700Bold', fontSize: 13, color: colors.ink },
  supportBody: { fontFamily: 'Inter_400Regular', fontSize: 10.5, lineHeight: 15, color: colors.inkSoft, marginTop: 2 },
  supportButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  lastUpdate: { textAlign: 'center', fontFamily: 'Inter_500Medium', fontSize: 9.5, color: colors.mutedLight, marginTop: 20 },
});
