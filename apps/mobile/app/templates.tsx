import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { TemplateCard } from '@/components/Cards';
import { IconButton, Pill, Screen } from '@/components/Screen';
import { EmptyState } from '@/components/ui';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, gradients, layout, radii } from '@/theme';
import type { CollectionSlug } from '@/types';

export default function TemplateLibrary() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { startDraft, templates, collections } = useApp();
  const [query, setQuery] = useState('');
  const [slug, setSlug] = useState<CollectionSlug | 'all'>('all');
  const [premiumOnly, setPremiumOnly] = useState(false);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return templates.filter((template) => {
      const collection = collections.find((item) => item.slug === template.collectionSlug);
      const matchesSlug = slug === 'all' || template.collectionSlug === slug;
      const matchesPremium = !premiumOnly || template.isPremium;
      const matchesQuery =
        !needle ||
        [template.title, template.subtitle, template.category, collection?.name ?? '']
          .join(' ')
          .toLowerCase()
          .includes(needle);
      return matchesSlug && matchesPremium && matchesQuery;
    });
  }, [query, slug, premiumOnly, templates, collections]);

  const sendMode = mode === 'send';

  const writeFromScratch = () => {
    startDraft();
    router.push('/compose/message?custom=1');
  };

  return (
    <Screen>
      <View style={styles.topRow}>
        <IconButton icon="arrow-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} accessibilityLabel="Go back" />
        <Text style={styles.topTitle}>Template library</Text>
        <View style={styles.topSpacer} />
      </View>

      <Text style={styles.eyebrow}>{sendMode ? 'Step one of your message' : 'The full library'}</Text>
      <Text style={styles.title}>{sendMode ? 'Start with the\nright words.' : 'Find the words\nthat fit.'}</Text>
      <Text style={styles.sub}>{templates.length} meticulously written designs across five collections. Personalise every one.</Text>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={17} color={colors.mutedLight} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search occasion, mood or words…"
          placeholderTextColor={colors.mutedLight}
          style={styles.searchInput}
          autoCorrect={false}
          returnKeyType="search"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={17} color={colors.mutedLight} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsBleed} contentContainerStyle={styles.chips}>
        <Pressable onPress={() => setSlug('all')} style={[styles.chip, slug === 'all' && styles.chipActive]}>
          <Text style={[styles.chipText, slug === 'all' && styles.chipTextActive]}>All designs</Text>
        </Pressable>
        {collections.map((collection) => {
          const selected = slug === collection.slug;
          return (
            <Pressable key={collection.slug} onPress={() => setSlug(collection.slug)} style={[styles.chip, selected && styles.chipActive]}>
              <View style={[styles.chipDot, { backgroundColor: collection.colorHex === '#FFD21F' ? colors.goldDeep : collection.colorHex }]} />
              <Text style={[styles.chipText, selected && styles.chipTextActive]}>{collection.name}</Text>
            </Pressable>
          );
        })}
        <Pressable onPress={() => setPremiumOnly((value) => !value)} style={[styles.chip, premiumOnly && styles.chipActive]}>
          <Ionicons name="star" size={11} color={premiumOnly ? colors.gold : colors.goldDeep} />
          <Text style={[styles.chipText, premiumOnly && styles.chipTextActive]}>Premium</Text>
        </Pressable>
      </ScrollView>

      <Pressable onPress={writeFromScratch}>
        <LinearGradient colors={gradients.goldSoft} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.scratch}>
          <View style={styles.scratchIcon}>
            <Ionicons name="pencil" size={16} color={colors.purple} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.scratchTitle}>Write from scratch</Text>
            <Text style={styles.scratchBody}>A blank page, your own voice, a gift to match.</Text>
          </View>
          <Ionicons name="arrow-forward" size={16} color={colors.purple} />
        </LinearGradient>
      </Pressable>

      <View style={styles.resultsHead}>
        <Text style={styles.resultsTitle}>{results.length} {results.length === 1 ? 'design' : 'designs'}</Text>
        <Pill tone="gold">{slug === 'all' ? 'All collections' : collections.find((item) => item.slug === slug)?.name ?? ''}</Pill>
      </View>

      {results.length > 0 ? (
        <View style={styles.grid}>
          {results.map((template) => (
            <TemplateCard key={template.id} template={template} style={styles.cell} onPress={() => router.push(`/template/${template.id}`)} />
          ))}
        </View>
      ) : (
        <EmptyState
          icon="search-outline"
          title="No words found"
          body="Try a different occasion or clear your filters to see the full collection."
          actionLabel="Clear filters"
          onAction={() => {
            setQuery('');
            setSlug('all');
            setPremiumOnly(false);
          }}
        />
      )}

      <Text style={styles.footerNote}>Tip: your recipient’s first name is added to the message automatically.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  topTitle: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.muted, letterSpacing: 0.5 },
  topSpacer: { width: 42 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 36, letterSpacing: -0.7, color: colors.ink, marginTop: 4 },
  sub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 7, maxWidth: 340 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 50, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14, marginTop: 18 },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.ink, paddingVertical: 0 },
  chipsBleed: { marginHorizontal: -layout.screenPadding, marginTop: 14, marginBottom: 12 },
  chips: { paddingHorizontal: layout.screenPadding, gap: 7 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: radii.pill, paddingHorizontal: 11, paddingVertical: 7, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chipActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  chipText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.muted },
  chipTextActive: { color: colors.white },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  scratch: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radii.lg, padding: 12, borderWidth: 1, borderColor: 'rgba(246,185,0,0.22)' },
  scratchIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.72)', alignItems: 'center', justifyContent: 'center' },
  scratchTitle: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  scratchBody: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.muted, marginTop: 1 },
  resultsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 11 },
  resultsTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '48.4%', flexGrow: 1 },
  footerNote: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.mutedLight, textAlign: 'center', marginTop: 20 },
});
