import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { LogoMark } from '@/components/Logo';
import { collectionBySlug } from '@/lib/constants';
import { formatGHS } from '@/lib/format';
import { collectionGradients, colors, radii, shadows, spacing } from '@/theme';
import type { CollectionSlug, MediaAttachment } from '@/types';

export function MessagePreview({
  collectionSlug,
  subject,
  body,
  recipientName,
  senderName,
  giftAmountPesewas,
  media = [],
  compact = false,
  style,
}: {
  collectionSlug?: CollectionSlug;
  subject: string;
  body: string;
  recipientName?: string;
  senderName?: string;
  giftAmountPesewas?: number;
  media?: MediaAttachment[];
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const collection = collectionBySlug(collectionSlug);
  const image = media.find((item) => item.type === 'image');
  const video = media.find((item) => item.type === 'video');

  return (
    <View style={[styles.frame, shadows.lifted, style]}>
      <View style={styles.card}>
        <LinearGradient
          colors={collectionGradients[collection.slug]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.header, compact && styles.headerCompact]}
        >
          <View style={styles.headerGlow} />
          <View style={styles.orbitOne} />
          <View style={styles.orbitTwo} />
          <View style={styles.headerTop}>
            <View style={styles.collectionTag}>
              <Text style={styles.collectionTagText}>{collection.name} collection</Text>
            </View>
            <LogoMark size={26} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.kicker}>A message for</Text>
            <Text style={[styles.recipient, compact && { fontSize: 27, lineHeight: 32 }]} numberOfLines={2}>
              {recipientName?.trim() || 'Someone special'}
            </Text>
          </View>
        </LinearGradient>

        {image ? (
          <Image source={{ uri: image.uri }} style={[styles.media, compact && { height: 120 }]} contentFit="cover" />
        ) : null}
        {video ? (
          <View style={[styles.videoStrip, { backgroundColor: collection.accentHex }]}>
            <View style={styles.videoIcon}>
              <Ionicons name="play" size={13} color={colors.white} />
            </View>
            <Text style={styles.videoLabel}>A short video greeting is attached</Text>
          </View>
        ) : null}

        <View style={styles.paper}>
          <View style={styles.paperOrnament}>
            <View style={styles.rule} />
            <Ionicons name="sparkles" size={13} color={collection.colorHex === '#FFD21F' ? colors.goldDeep : collection.colorHex} />
            <View style={styles.rule} />
          </View>
          <Text style={[styles.subject, compact && { fontSize: 21, lineHeight: 26 }]}>{subject || 'Your message'}</Text>
          <Text style={styles.body} numberOfLines={compact ? 7 : undefined}>
            {body || 'Your words will appear here.'}
          </Text>
          <View style={styles.signatureBlock}>
            <Text style={styles.signatureLabel}>With warmth,</Text>
            <Text style={styles.signature}>{senderName?.trim() || 'Your name'}</Text>
          </View>
          <View style={styles.footer}>
            <View style={{ flex: 1 }}>
              <Text style={styles.via}>SENT WITH UBUNTUPAY</Text>
              <Text style={styles.tagline}>Send. Celebrate. Connect.</Text>
            </View>
            {giftAmountPesewas ? (
              <View style={styles.giftSeal}>
                <Text style={styles.giftLabel}>GIFT</Text>
                <Text style={styles.giftAmount}>{formatGHS(giftAmountPesewas, { decimals: false })}</Text>
              </View>
            ) : (
              <View style={styles.miniSeal}>
                <Ionicons name="gift-outline" size={18} color={colors.goldDeep} />
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 30, backgroundColor: colors.purpleDeep, padding: 4 },
  card: { borderRadius: 27, overflow: 'hidden', backgroundColor: '#FFFDF8' },
  header: { minHeight: 176, padding: spacing.lg + 2, justifyContent: 'space-between', overflow: 'hidden' },
  headerCompact: { minHeight: 136 },
  headerGlow: { position: 'absolute', right: -50, top: -70, width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(255,255,255,0.10)' },
  orbitOne: { position: 'absolute', right: -40, bottom: -80, width: 220, height: 220, borderRadius: 110, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  orbitTwo: { position: 'absolute', right: 30, bottom: -40, width: 120, height: 120, borderRadius: 60, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  collectionTag: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 4 },
  collectionTagText: { fontFamily: 'Inter_600SemiBold', fontSize: 8.5, letterSpacing: 1.3, textTransform: 'uppercase', color: 'rgba(255,255,255,0.9)' },
  headerText: { marginTop: spacing.lg },
  kicker: { fontFamily: 'Inter_500Medium', fontSize: 10, letterSpacing: 1.4, textTransform: 'uppercase', color: 'rgba(255,255,255,0.62)' },
  recipient: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 33, lineHeight: 38, letterSpacing: -0.6, color: colors.white, marginTop: 3 },
  media: { width: '100%', height: 180 },
  videoStrip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.lg, paddingVertical: 10 },
  videoIcon: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  videoLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 10.5, color: colors.inkSoft },
  paper: { padding: spacing.xl },
  paperOrnament: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.lg },
  rule: { height: 1, flex: 1, backgroundColor: 'rgba(75,12,145,0.12)' },
  subject: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 25, lineHeight: 31, letterSpacing: -0.4, color: colors.ink },
  body: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 23.5, color: colors.inkSoft, marginTop: spacing.md },
  signatureBlock: { marginTop: spacing.xl },
  signatureLabel: { fontFamily: 'Inter_400Regular', fontSize: 11.5, color: colors.muted },
  signature: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 19, color: colors.purple, marginTop: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xl, paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: 'rgba(75,12,145,0.1)' },
  via: { fontFamily: 'Inter_700Bold', fontSize: 8, letterSpacing: 1.5, color: colors.purple },
  tagline: { fontFamily: 'Inter_400Regular', fontSize: 9.5, color: colors.muted, marginTop: 2 },
  giftSeal: { backgroundColor: colors.gold, borderRadius: 999, width: 62, height: 62, alignItems: 'center', justifyContent: 'center' },
  giftLabel: { fontFamily: 'Inter_700Bold', fontSize: 7, letterSpacing: 1.2, color: 'rgba(23,13,39,0.65)' },
  giftAmount: { fontFamily: 'Inter_800ExtraBold', fontSize: 12.5, color: colors.ink, marginTop: 1 },
  miniSeal: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' },
});
