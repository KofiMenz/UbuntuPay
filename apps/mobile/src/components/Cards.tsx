import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { Avatar, Badge, PressableScale, Surface } from '@/components/ui';
import { MESSAGE_STATUS_META, collectionBySlug } from '@/lib/constants';
import { collectionGradients, colors, gradients, radii, shadows, spacing } from '@/theme';
import type { CollectionMeta, Message, Template } from '@/types';
import { formatGHSShort, timeAgo } from '@/lib/format';
import { templateCount } from '@/lib/catalog';

export function CollectionCard({
  collection,
  onPress,
  compact = false,
}: {
  collection: CollectionMeta;
  onPress: () => void;
  compact?: boolean;
}) {
  const count = templateCount(collection.slug);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={`${collection.name} collection, ${count} templates`}
      style={[styles.collectionOuter, compact ? { width: 256 } : { width: '100%' }]}
    >
      <LinearGradient
        colors={collectionGradients[collection.slug]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.collectionCard, compact ? styles.collectionCardCompact : styles.collectionCardFull]}
      >
        <View pointerEvents="none" style={styles.collectionGlow} />
        <View pointerEvents="none" style={styles.ringLarge} />
        <View pointerEvents="none" style={styles.ringSmall} />
        <View style={styles.collectionTop}>
          <View style={[styles.collectionIcon, compact ? styles.collectionIconCompact : styles.collectionIconFull]}>
            <Ionicons name={collection.icon as never} size={compact ? 16 : 18} color={colors.purpleDeep} />
          </View>
          <View style={styles.collectionIndex}>
            <Text style={styles.collectionIndexText}>0{collection.sortOrder}</Text>
          </View>
        </View>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Text style={[styles.collectionName, compact ? styles.collectionNameCompact : styles.collectionNameFull]}>{collection.name}</Text>
          <Text style={[styles.collectionTagline, compact ? styles.collectionTaglineCompact : styles.collectionTaglineFull]} numberOfLines={1}>{collection.tagline}</Text>
        </View>
        <View style={[styles.collectionFooter, compact ? styles.collectionFooterCompact : styles.collectionFooterFull]}>
          <Text style={styles.collectionCount}>{count} templates</Text>
          <View style={styles.collectionArrow}>
            <Ionicons name="arrow-forward" size={15} color={colors.ink} />
          </View>
        </View>
      </LinearGradient>
    </PressableScale>
  );
}

export function TemplateCard({ template, onPress, style }: { template: Template; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const collection = collectionBySlug(template.collectionSlug);
  return (
    <PressableScale onPress={onPress} style={style} accessibilityLabel={`${template.title} template`}>
      <Surface style={styles.templateCard}>
        <View style={styles.templateTop}>
          <View style={[styles.collectionDot, { backgroundColor: collection.colorHex }]} />
          <Text style={styles.templateCategory}>{template.category}</Text>
          {template.isPremium ? (
            <View style={styles.premiumPill}>
              <Ionicons name="star" size={9} color={colors.warning} />
              <Text style={styles.premiumText}>Premium</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.templateTitle} numberOfLines={2}>{template.title}</Text>
        <Text style={styles.templateSubtitle} numberOfLines={1}>{template.subtitle}</Text>
        <View style={styles.templateFooter}>
          <Text style={[styles.templateCollection, { color: collection.colorHex === '#FFD21F' ? colors.goldDeep : collection.colorHex }]}>
            {collection.name} collection
          </Text>
          <Ionicons name="arrow-forward" size={15} color={colors.muted} />
        </View>
      </Surface>
    </PressableScale>
  );
}

export function MessageCard({ message, onPress }: { message: Message; onPress: () => void }) {
  const collection = collectionBySlug(message.collectionSlug);
  const meta = MESSAGE_STATUS_META[message.status];
  return (
    <PressableScale onPress={onPress} accessibilityLabel={`Message for ${message.recipient.fullName}, ${meta.label}`}>
      <Surface style={styles.messageCard} padded={false}>
        <View style={[styles.messageStripe, { backgroundColor: collection.colorHex === '#FFD21F' ? colors.goldDeep : collection.colorHex }]} />
        <View style={styles.messageBody}>
          <Avatar name={message.recipient.fullName} size={44} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <View style={styles.messageTop}>
              <Text style={styles.messageName} numberOfLines={1}>{message.recipient.fullName}</Text>
              <Text style={styles.messageTime}>{timeAgo(message.createdAt)}</Text>
            </View>
            <Text style={styles.messageSubject} numberOfLines={1}>{message.subject}</Text>
            <View style={styles.messageBottom}>
              <Badge label={meta.label} tone={meta.tone} />
              <Text style={styles.messageAmount}>{formatGHSShort(message.giftAmountPesewas)}</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={17} color={colors.mutedLight} style={{ marginLeft: 8 }} />
        </View>
      </Surface>
    </PressableScale>
  );
}

export function MiniTemplate({ template, onPress }: { template: Template; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} style={{ width: 218 }}>
      <LinearGradient colors={gradients.goldSoft} style={styles.miniTemplate}>
        <View style={[styles.miniBadge, { backgroundColor: 'rgba(75,12,145,0.07)' }]}>
          <Text style={styles.miniCategory}>{template.category}</Text>
        </View>
        <Text style={styles.miniTitle} numberOfLines={2}>{template.title}</Text>
        <Text style={styles.miniBody} numberOfLines={2}>{template.subtitle}</Text>
        <View style={styles.miniFooter}>
          <Text style={styles.miniLink}>Preview</Text>
          <Ionicons name="arrow-forward" size={13} color={colors.purple} />
        </View>
      </LinearGradient>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  collectionOuter: { borderRadius: radii.xl },
  collectionCard: { borderRadius: radii.xl, padding: spacing.lg, overflow: 'hidden', ...shadows.card },
  collectionCardFull: { height: 162, padding: 16 },
  collectionIconFull: { width: 34, height: 34, borderRadius: 11 },
  collectionNameFull: { fontSize: 27 },
  collectionTaglineFull: { fontSize: 11, marginTop: 2 },
  collectionFooterFull: { marginTop: 12 },
  collectionCardCompact: { height: 148, padding: 14 },
  collectionIconCompact: { width: 32, height: 32, borderRadius: 10 },
  collectionNameCompact: { fontSize: 24 },
  collectionTaglineCompact: { fontSize: 10.5, marginTop: 1 },
  collectionFooterCompact: { marginTop: 9 },
  collectionGlow: { position: 'absolute', right: -40, top: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.10)' },
  ringLarge: { position: 'absolute', right: -34, bottom: -60, width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  ringSmall: { position: 'absolute', right: 14, bottom: -26, width: 110, height: 110, borderRadius: 55, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  collectionTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  collectionIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  collectionIndex: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 4 },
  collectionIndexText: { fontFamily: 'Inter_700Bold', fontSize: 9.5, letterSpacing: 1.2, color: 'rgba(255,255,255,0.86)' },
  collectionName: { fontFamily: 'Inter_700Bold', fontSize: 31, letterSpacing: -0.6, color: colors.white },
  collectionTagline: { fontFamily: 'Inter_400Regular', fontSize: 11.5, color: 'rgba(255,255,255,0.72)', marginTop: 2 },
  collectionFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  collectionCount: { fontFamily: 'Inter_500Medium', fontSize: 10.5, letterSpacing: 0.2, color: 'rgba(255,255,255,0.62)' },
  collectionArrow: { width: 27, height: 27, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },

  templateCard: { borderRadius: radii.xl, padding: spacing.lg },
  templateTop: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 20 },
  collectionDot: { width: 7, height: 7, borderRadius: 4 },
  templateCategory: { fontFamily: 'Inter_600SemiBold', fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.muted },
  premiumPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.goldTint, borderRadius: radii.pill, paddingHorizontal: 7, paddingVertical: 3, marginLeft: 'auto' },
  premiumText: { fontFamily: 'Inter_700Bold', fontSize: 8.5, color: colors.warning, letterSpacing: 0.3 },
  templateTitle: { fontFamily: 'Inter_700Bold', fontSize: 20, lineHeight: 25, letterSpacing: -0.3, color: colors.ink, marginTop: 9 },
  templateSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 12, color: colors.muted, marginTop: 5 },
  templateFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.line },
  templateCollection: { fontFamily: 'Inter_600SemiBold', fontSize: 10.5 },

  messageCard: { flexDirection: 'row', borderRadius: radii.xl, overflow: 'hidden' },
  messageStripe: { width: 4 },
  messageBody: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: spacing.md + 1 },
  messageTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  messageName: { flex: 1, fontFamily: 'Inter_700Bold', fontSize: 13.5, color: colors.ink },
  messageTime: { fontFamily: 'Inter_400Regular', fontSize: 10, color: colors.mutedLight },
  messageSubject: { fontFamily: 'Inter_400Regular', fontSize: 11.5, color: colors.muted, marginTop: 2 },
  messageBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 7 },
  messageAmount: { fontFamily: 'Inter_700Bold', fontSize: 12, color: colors.ink },

  miniTemplate: { borderRadius: radii.lg, padding: spacing.md + 2, minHeight: 146, borderWidth: 1, borderColor: 'rgba(246,185,0,0.18)' },
  miniBadge: { alignSelf: 'flex-start', borderRadius: radii.pill, paddingHorizontal: 7, paddingVertical: 3 },
  miniCategory: { fontFamily: 'Inter_600SemiBold', fontSize: 8.5, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.purple },
  miniTitle: { fontFamily: 'Inter_700Bold', fontSize: 17, lineHeight: 21, color: colors.ink, marginTop: 8 },
  miniBody: { fontFamily: 'Inter_400Regular', fontSize: 10.5, lineHeight: 15, color: colors.muted, marginTop: 3 },
  miniFooter: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 'auto', paddingTop: 8 },
  miniLink: { fontFamily: 'Inter_700Bold', fontSize: 10, color: colors.purple },
});
