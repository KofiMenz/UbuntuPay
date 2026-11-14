import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TemplateCard } from '@/components/Cards';
import { IconButton, Screen } from '@/components/Screen';
import { Button, Surface } from '@/components/ui';
import { useApp } from '@/store/AppProvider';
import { collectionGradients, colors, fonts, radii, shadows } from '@/theme';

export default function CollectionDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { startDraft, updateDraft, collections, templates } = useApp();
  const collection = collections.find((item) => item.slug === slug) ?? collections[0];
  const items = templates.filter((template) => template.collectionSlug === collection.slug);
  const categories = Array.from(new Set(items.map((template) => template.category))).slice(0, 4);

  const startCustom = () => {
    startDraft();
    updateDraft({ collectionSlug: collection.slug });
    router.push('/compose/message?custom=1');
  };

  return (
    <Screen>
      <View style={styles.topRow}>
        <IconButton icon="arrow-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/collections'))} accessibilityLabel="Go back" />
        <Text style={styles.topTitle}>Collection</Text>
        <View style={styles.topSpacer} />
      </View>

      <LinearGradient colors={collectionGradients[collection.slug]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" style={styles.glow} />
        <View pointerEvents="none" style={styles.ring} />
        <Text style={styles.monogram}>{collection.monogram}</Text>
        <View style={styles.heroTop}>
          <View style={styles.iconChip}>
            <Ionicons name={collection.icon as never} size={22} color={colors.purpleDeep} />
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{items.length} TEMPLATES</Text>
          </View>
        </View>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Text style={styles.heroEyebrow}>THE {collection.name.toUpperCase()} COLLECTION</Text>
          <Text style={styles.heroTitle}>{collection.tagline}</Text>
          <Text style={styles.heroBody}>{collection.description}</Text>
        </View>
      </LinearGradient>

      <View style={styles.catRow}>
        {categories.map((category) => (
          <View key={category} style={styles.catChip}>
            <Text style={styles.catText}>{category}</Text>
          </View>
        ))}
      </View>

      <View style={styles.listHead}>
        <Text style={styles.listTitle}>Choose your words</Text>
        <Text style={styles.listCount}>{items.length} designs</Text>
      </View>

      <View style={styles.grid}>
        {items.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            style={styles.cell}
            onPress={() => router.push(`/template/${template.id}`)}
          />
        ))}
      </View>

      <Surface style={styles.customCard} padded={false}>
        <LinearGradient colors={['#1A0436', '#2A0756']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.customInner}>
          <View style={styles.customIcon}>
            <Ionicons name="pencil" size={18} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.customTitle}>Prefer your own words?</Text>
            <Text style={styles.customBody}>Start with a blank page and craft something only you could write.</Text>
          </View>
          <Button title="Write" size="sm" fullWidth={false} onPress={startCustom} style={{ paddingHorizontal: 4 }} />
        </LinearGradient>
      </Surface>

      <Text style={styles.footerNote}>Every design can be personalised and paired with a gift from GHS 10 to GHS 1,000.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  topTitle: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.muted, letterSpacing: 0.5 },
  topSpacer: { width: 42 },
  hero: { height: 330, borderRadius: radii.xxl, padding: 19, overflow: 'hidden', ...shadows.lifted },
  glow: { position: 'absolute', right: -60, top: -70, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.12)' },
  ring: { position: 'absolute', right: -40, bottom: -110, width: 250, height: 250, borderRadius: 125, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  monogram: { position: 'absolute', right: -4, top: 30, fontFamily: fonts.display, fontSize: 230, color: 'rgba(255,255,255,0.07)', lineHeight: 250 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconChip: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  countPill: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: 'rgba(255,255,255,0.08)' },
  countText: { fontFamily: fonts.bold, fontSize: 7.5, letterSpacing: 1.3, color: 'rgba(255,255,255,0.85)' },
  heroEyebrow: { fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.8, color: 'rgba(255,255,255,0.6)', marginBottom: 8 },
  heroTitle: { fontFamily: fonts.display, fontSize: 33, lineHeight: 37, letterSpacing: -0.8, color: colors.white, maxWidth: 300 },
  heroBody: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 18, color: 'rgba(255,255,255,0.6)', marginTop: 8, maxWidth: 300 },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 16 },
  catChip: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 5 },
  catText: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.muted },
  listHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 24, marginBottom: 12 },
  listTitle: { fontFamily: fonts.display, fontSize: 23, letterSpacing: -0.4, color: colors.ink },
  listCount: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '48.4%', flexGrow: 1 },
  customCard: { marginTop: 24, borderRadius: radii.xl, overflow: 'hidden' },
  customInner: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 14 },
  customIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(246,185,0,0.14)', alignItems: 'center', justifyContent: 'center' },
  customTitle: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.white },
  customBody: { fontFamily: fonts.regular, fontSize: 9.5, lineHeight: 14, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  footerNote: { fontFamily: fonts.regular, fontSize: 9.5, lineHeight: 14, color: colors.mutedLight, textAlign: 'center', marginTop: 18 },
});
