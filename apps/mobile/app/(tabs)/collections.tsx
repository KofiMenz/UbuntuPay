import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CollectionCard } from '@/components/Cards';
import { IconButton, Screen } from '@/components/Screen';
import { Surface } from '@/components/ui';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, gradients, radii, shadows } from '@/theme';

export default function Collections() {
  const { collections, templates } = useApp();
  return (
    <Screen tab>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>The library</Text>
          <Text style={styles.title}>Collections</Text>
          <Text style={styles.sub}>{collections.length} feelings, {templates.length} thoughtfully written templates.</Text>
        </View>
        <IconButton icon="search-outline" onPress={() => router.push('/templates')} accessibilityLabel="Search templates" />
      </View>

      <Pressable onPress={() => router.push('/templates')} style={styles.searchBar} accessibilityRole="search">
        <Ionicons name="search" size={17} color={colors.mutedLight} />
        <Text style={styles.searchText}>Search by occasion, mood or words…</Text>
        <View style={styles.searchFilter}>
          <Ionicons name="options-outline" size={14} color={colors.purple} />
        </View>
      </Pressable>

      <LinearGradient colors={gradients.goldSoft} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.note}>
        <View style={styles.noteIcon}>
          <Ionicons name="gift-outline" size={16} color={colors.warning} />
        </View>
        <Text style={styles.noteText}>Every message can carry a gift from GHS 10 to GHS 1,000.</Text>
      </LinearGradient>

      <View style={{ gap: 14, marginTop: 18 }}>
        {collections.map((collection) => (
          <View key={collection.slug}>
            <CollectionCard collection={collection} onPress={() => router.push(`/collections/${collection.slug}`)} />
            <Text style={styles.description}>{collection.description}</Text>
          </View>
        ))}
      </View>

      <Pressable onPress={() => router.push('/templates')} style={styles.allTemplates} accessibilityRole="button">
        <Surface style={styles.allTemplatesInner}>
          <View style={styles.allIcon}>
            <Ionicons name="albums-outline" size={19} color={colors.purple} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.allTitle}>Browse the full library</Text>
            <Text style={styles.allBody}>Filter by collection, occasion or premium designs.</Text>
          </View>
          <Ionicons name="arrow-forward" size={17} color={colors.purple} />
        </Surface>
      </Pressable>

      <View style={styles.footerNote}>
        <Ionicons name="sparkles-outline" size={12} color={colors.goldDeep} />
        <Text style={styles.footerText}>New words are added every season by our Accra editorial circle.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 4, marginBottom: 16 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep },
  title: { fontFamily: fonts.display, fontSize: 34, letterSpacing: -0.8, color: colors.ink, marginTop: 3 },
  sub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 4, maxWidth: 310 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 48, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingLeft: 14, paddingRight: 7, ...shadows.card },
  searchText: { flex: 1, fontFamily: fonts.regular, fontSize: 12.5, color: colors.mutedLight },
  searchFilter: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: radii.md, paddingHorizontal: 12, paddingVertical: 10, marginTop: 12, borderWidth: 1, borderColor: 'rgba(246,185,0,0.2)' },
  noteIcon: { width: 26, height: 26, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  noteText: { flex: 1, fontFamily: fonts.medium, fontSize: 10.5, lineHeight: 15, color: colors.warning },
  description: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 17, color: colors.muted, marginTop: 8, paddingHorizontal: 4 },
  allTemplates: { marginTop: 22 },
  allTemplatesInner: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 14 },
  allIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  allTitle: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink },
  allBody: { fontFamily: fonts.regular, fontSize: 10.5, color: colors.muted, marginTop: 2 },
  footerNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 20 },
  footerText: { fontFamily: fonts.medium, fontSize: 9, color: colors.mutedLight, textAlign: 'center' },
});
