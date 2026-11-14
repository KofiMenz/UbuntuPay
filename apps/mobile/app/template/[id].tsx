import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { MessagePreview } from '@/components/MessagePreview';
import { IconButton, Screen } from '@/components/Screen';
import { Button, InfoBanner, SectionHeader, Surface } from '@/components/ui';
import { applyTemplate } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';

const PERSONALISE = [
  { icon: 'person-outline' as const, title: 'Recipient name', body: 'Filled in automatically' },
  { icon: 'create-outline' as const, title: 'Your words', body: 'Edit every line' },
  { icon: 'images-outline' as const, title: 'Photo or video', body: 'Add one memory' },
  { icon: 'gift-outline' as const, title: 'Gift amount', body: 'GHS 10 to GHS 1,000' },
];

export default function TemplatePreview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { startDraft, templates, collections } = useApp();
  const template = templates.find((item) => item.id === id);

  if (!template) {
    return (
      <Screen>
        <Text style={styles.eyebrow}>Template</Text>
        <Text style={styles.title}>This template could not be found.</Text>
        <Button title="Back to the library" onPress={() => router.replace('/templates')} style={{ marginTop: 20 }} />
      </Screen>
    );
  }

  const collection = collections.find((item) => item.slug === template.collectionSlug) ?? collections[0];
  const previewBody = applyTemplate(template.body, { name: 'Kojo', sender: 'Ama', years: 'seven' });

  const use = () => {
    startDraft(template.id);
    router.push('/compose/message');
  };

  const share = () => {
    void Share.share({ message: `${template.title} — ${template.subtitle}\n\n${previewBody}\n\nSent with UbuntuPay.` });
  };

  return (
    <Screen>
      <View style={styles.topRow}>
        <IconButton icon="arrow-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/templates'))} accessibilityLabel="Go back" />
        <Text style={styles.topTitle}>Template preview</Text>
        <IconButton icon="share-outline" onPress={share} accessibilityLabel="Share template" />
      </View>

      <View style={styles.metaRow}>
        <View style={[styles.collectionDot, { backgroundColor: collection.colorHex === '#FFD21F' ? colors.goldDeep : collection.colorHex }]} />
        <Text style={styles.collectionName}>{collection.name} collection</Text>
        <View style={styles.metaDot} />
        <Text style={styles.category}>{template.category}</Text>
        {template.isPremium ? (
          <View style={styles.premium}>
            <Ionicons name="star" size={9} color={colors.warning} />
            <Text style={styles.premiumText}>Premium</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.title}>{template.title}</Text>
      <Text style={styles.subtitle}>{template.subtitle}</Text>

      <View style={styles.previewHead}>
        <SectionHeader title="A look inside" subtitle="Previewed with sample names." />
      </View>

      <MessagePreview
        collectionSlug={template.collectionSlug}
        subject={template.title}
        body={previewBody}
        recipientName="Kojo"
        senderName="Ama"
        giftAmountPesewas={20000}
      />

      <View style={styles.tipRow}>
        <Ionicons name="sparkles-outline" size={13} color={colors.goldDeep} />
        <Text style={styles.tipText}>Placeholders adapt to your recipient, your sign-off and the years you have shared.</Text>
      </View>

      <Text style={styles.sectionTitle}>Make it yours</Text>
      <View style={styles.personaliseGrid}>
        {PERSONALISE.map((item) => (
          <Surface key={item.title} style={styles.personaliseCard}>
            <View style={styles.personaliseIcon}>
              <Ionicons name={item.icon} size={16} color={colors.purple} />
            </View>
            <Text style={styles.personaliseTitle}>{item.title}</Text>
            <Text style={styles.personaliseBody}>{item.body}</Text>
          </Surface>
        ))}
      </View>

      <InfoBanner
        icon="receipt-outline"
        tone="gold"
        title="Transparent pricing"
        body="A 10% service fee applies to the gift. Your exact total, including mobile money processing, is shown before you pay."
        style={{ marginTop: 16 }}
      />

      <Button title="Use this template" icon="create-outline" onPress={use} style={{ marginTop: 20 }} />
      <Pressable onPress={() => router.push('/templates')} style={styles.secondary} accessibilityRole="button">
        <Text style={styles.secondaryText}>Browse more templates</Text>
      </Pressable>

      <Text style={styles.footer}>Demonstration preview · no payment is taken on this screen.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  topTitle: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.muted, letterSpacing: 0.5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  collectionDot: { width: 7, height: 7, borderRadius: 4 },
  collectionName: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.inkSoft },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.mutedLight, marginHorizontal: 2 },
  category: { fontFamily: fonts.semibold, fontSize: 9, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.muted },
  premium: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.goldTint, borderRadius: radii.pill, paddingHorizontal: 7, paddingVertical: 3, marginLeft: 4 },
  premiumText: { fontFamily: fonts.bold, fontSize: 8, color: colors.warning },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 37, letterSpacing: -0.7, color: colors.ink },
  eyebrow: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.muted, marginBottom: 8 },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.muted, marginTop: 7 },
  previewHead: { marginTop: 24 },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 12, paddingHorizontal: 4 },
  tipText: { flex: 1, fontFamily: fonts.regular, fontSize: 9.5, lineHeight: 14, color: colors.mutedLight },
  sectionTitle: { fontFamily: fonts.display, fontSize: 21, color: colors.ink, letterSpacing: -0.4, marginTop: 24, marginBottom: 11 },
  personaliseGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  personaliseCard: { width: '48.5%', flexGrow: 1, padding: 12, borderRadius: radii.lg },
  personaliseIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  personaliseTitle: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
  personaliseBody: { fontFamily: fonts.regular, fontSize: 9, lineHeight: 13, color: colors.muted, marginTop: 2 },
  secondary: { alignItems: 'center', paddingVertical: 14 },
  secondaryText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.purple },
  footer: { fontFamily: fonts.regular, fontSize: 9, color: colors.mutedLight, textAlign: 'center', marginTop: 2 },
});
