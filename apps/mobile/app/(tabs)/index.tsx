import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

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

      <LinearGradient colors={gradients.purpleLift} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" style={styles.heroGlow} />
        <View pointerEvents="none" style={styles.heroRing} />
        <View pointerEvents="none" style={styles.heroRingSmall} />
        <View style={styles.heroTop}>
          <View style={styles.heroPill}>
            <Ionicons name="sparkles" size={10} color={colors.gold} />
            <Text style={styles.heroPillText}>THE UBUNTUPAY WAY</Text>
          </View>
          <View style={styles.heroSeal}>
            <Text style={styles.heroSealText}>GHS</Text>
          </View>
        </View>
        <Text style={styles.heroTitle}>Words wrapped{'\n'}in gold.</Text>
        <Text style={styles.heroBody}>Choose a message, add a gift, and make someone’s ordinary day unforgettable.</Text>
        <View style={styles.heroActions}>
          <Button title="Send a message" iconRight="arrow-forward" size="md" onPress={() => router.push('/templates?mode=send')} fullWidth={false} style={{ paddingHorizontal: 4 }} />
        </View>
        <View style={styles.heroStats}>
          <View>
            <Text style={styles.heroStatValue}>{delivered}</Text>
            <Text style={styles.heroStatLabel}>DELIVERED</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View>
            <Text style={styles.heroStatValue}>{formatGHSShort(gifted)}</Text>
            <Text style={styles.heroStatLabel}>GIFTED</Text>
          </View>
          {awaiting > 0 ? (
            <>
              <View style={styles.heroStatDivider} />
              <View>
                <Text style={styles.heroStatValue}>{awaiting}</Text>
                <Text style={styles.heroStatLabel}>TO PAY</Text>
              </View>
            </>
          ) : null}
        </View>
      </LinearGradient>

      <View style={styles.quickRow}>
        <QuickAction icon="grid-outline" label="Collections" hint="5 moods" onPress={() => router.push('/(tabs)/collections')} />
        <QuickAction icon="book-outline" label="Templates" hint="25 designs" onPress={() => router.push('/templates')} />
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
        <SectionHeader title="Choose a feeling" subtitle="Five collections, one thoughtful gesture." actionLabel="View all" onAction={() => router.push('/(tabs)/collections')} />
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
  greeting: { fontFamily: 'Inter_500Medium', fontSize: 11.5, color: colors.muted, letterSpacing: 1, textTransform: 'uppercase' },
  name: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 26, letterSpacing: -0.5, color: colors.ink, marginTop: 2 },
  demoStrip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.goldTint, borderRadius: radii.md, paddingHorizontal: 11, paddingVertical: 8, marginBottom: 13 },
  demoDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.goldDeep },
  demoStripText: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 9.5, color: colors.warning },
  hero: { borderRadius: radii.xxl, padding: 20, overflow: 'hidden', marginTop: 2, ...shadows.lifted },
  heroGlow: { position: 'absolute', right: -70, top: -80, width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(246,185,0,0.16)' },
  heroRing: { position: 'absolute', right: -30, bottom: -100, width: 230, height: 230, borderRadius: 115, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  heroRingSmall: { position: 'absolute', right: 30, bottom: -54, width: 140, height: 140, borderRadius: 70, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.pill },
  heroPillText: { fontFamily: 'Inter_700Bold', fontSize: 7, letterSpacing: 1.1, color: 'rgba(255,255,255,0.72)' },
  heroSeal: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  heroSealText: { fontFamily: 'Inter_800ExtraBold', fontSize: 8, color: colors.ink, letterSpacing: 0.4 },
  heroTitle: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 33, lineHeight: 37, letterSpacing: -0.8, color: colors.white, marginTop: 18 },
  heroBody: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 19, color: 'rgba(255,255,255,0.62)', marginTop: 8, maxWidth: 270 },
  heroActions: { marginTop: 16, flexDirection: 'row' },
  heroStats: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
  heroStatValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 17, color: colors.white, letterSpacing: -0.3 },
  heroStatLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 7, letterSpacing: 1.2, color: 'rgba(255,255,255,0.45)', marginTop: 2 },
  heroStatDivider: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.14)' },
  quickRow: { flexDirection: 'row', gap: 9, marginTop: 14 },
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
