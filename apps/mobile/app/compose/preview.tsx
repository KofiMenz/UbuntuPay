import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MessagePreview } from '@/components/MessagePreview';
import { PageHeader, Screen } from '@/components/Screen';
import { Avatar, Badge, Button, InfoBanner, StepProgress, Surface } from '@/components/ui';
import { NETWORKS, computeQuote } from '@/lib/constants';
import { formatGHS, formatPhone } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';

const STEPS = ['Words', 'Media', 'Recipient', 'Review'] as const;

export default function ComposePreview() {
  const { draft, user, isDemo } = useApp();
  const quote = draft.giftAmountPesewas > 0 ? computeQuote(draft.giftAmountPesewas) : null;
  const network = NETWORKS.find((item) => item.code === draft.recipient?.network);

  if (!draft.recipient) {
    return (
      <Screen>
        <PageHeader title="Review" onBack={() => router.back()} />
        <InfoBanner tone="gold" icon="person-outline" title="Choose a recipient first" body="We need to know who this message is for before you can review it." />
        <Button title="Choose recipient" onPress={() => router.replace('/compose/recipient')} style={{ marginTop: 16 }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader title="Review" subtitle="Step 4 · Almost there" onBack={() => router.back()} />
      <StepProgress current={4} labels={STEPS} />

      <Text style={styles.eyebrow}>Final look</Text>
      <Text style={styles.title}>This is exactly{'\n'}what they will see.</Text>
      <Text style={styles.sub}>Take a moment. Check the name, the words and the gift before payment.</Text>

      <View style={{ marginTop: 18 }}>
        <MessagePreview
          collectionSlug={draft.collectionSlug}
          subject={draft.subject}
          body={draft.body.replaceAll('[Recipient\'s name]', draft.recipient.fullName.split(' ')[0])}
          recipientName={draft.recipient.fullName.split(' ')[0]}
          senderName={user ? user.fullName.split(' ')[0] : undefined}
          giftAmountPesewas={draft.giftAmountPesewas || undefined}
          media={draft.media}
        />
      </View>

      <View style={styles.quickEdits}>
        <EditChip icon="create-outline" label="Words" onPress={() => router.push('/compose/message')} />
        <EditChip icon="images-outline" label={draft.media.length ? 'Media' : 'Add media'} onPress={() => router.push('/compose/media')} />
        <EditChip icon="person-outline" label="Recipient" onPress={() => router.push('/compose/recipient')} />
      </View>

      <Surface style={styles.deliveryCard} padded={false}>
        <View style={styles.deliveryHead}>
          <Text style={styles.cardLabel}>DELIVERING TO</Text>
          <Badge label="SMS notification" tone="blue" icon="chatbubble-outline" />
        </View>
        <View style={styles.deliveryRow}>
          <Avatar name={draft.recipient.fullName} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.deliveryName}>{draft.recipient.fullName}</Text>
            <Text style={styles.deliveryMeta}>{formatPhone(draft.recipient.phone)} · {network?.name}</Text>
          </View>
          <Pressable onPress={() => router.push('/compose/recipient')} hitSlop={8} accessibilityLabel="Change recipient">
            <Text style={styles.change}>Change</Text>
          </Pressable>
        </View>
        {draft.recipient.email ? <Text style={styles.emailNote}>A copy will also be sent to {draft.recipient.email}.</Text> : null}
      </Surface>

      <Surface style={styles.giftCard} padded={false}>
        <View style={styles.giftHead}>
          <View style={styles.giftIcon}>
            <Ionicons name="gift" size={17} color={colors.goldDeep} />
          </View>
          <Text style={styles.giftTitle}>Your gift</Text>
          <Pressable onPress={() => router.push('/amount')} hitSlop={8} accessibilityLabel="Change gift amount">
            <Text style={styles.change}>{quote ? 'Change' : 'Choose'}</Text>
          </Pressable>
        </View>
        {quote ? (
          <>
            <View style={styles.breakdown}>
              <Line label="Gift to recipient" value={formatGHS(quote.giftAmountPesewas)} />
              <Line label="UbuntuPay service fee (10%)" value={formatGHS(quote.commissionPesewas)} muted />
              <Line label="Mobile money processing (1.95%)" value={formatGHS(quote.processingFeePesewas)} muted />
              <View style={styles.totalDivider} />
              <Line label="Total you pay" value={formatGHS(quote.totalChargedPesewas)} bold />
            </View>
            <Text style={styles.recipientReceives}>{draft.recipient.fullName.split(' ')[0]} receives the full {formatGHS(quote.giftAmountPesewas)} gift.</Text>
          </>
        ) : (
          <View style={styles.giftEmpty}>
            <Text style={styles.giftEmptyTitle}>Add a gift to complete the gesture</Text>
            <Text style={styles.giftEmptyBody}>Choose any amount from GHS 10 to GHS 1,000. Fees are shown before payment.</Text>
          </View>
        )}
      </Surface>

      {isDemo ? (
        <InfoBanner
          tone="gold"
          icon="flask-outline"
          title="Simulation ahead"
          body="The next steps simulate a Paystack mobile money payment and delivery confirmation. No real money moves."
          style={{ marginTop: 14 }}
        />
      ) : null}

      <Button
        title={quote ? 'Continue to secure payment' : 'Choose a gift amount'}
        icon={quote ? 'lock-closed' : 'gift-outline'}
        onPress={() => router.push(quote ? '/checkout' : '/amount')}
        style={{ marginTop: 20 }}
      />
      <View style={styles.secureRow}>
        <Ionicons name="shield-checkmark-outline" size={12} color={colors.muted} />
        <Text style={styles.secureText}>Payment is verified before your message is released for delivery.</Text>
      </View>
    </Screen>
  );
}

function EditChip({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.editChip} accessibilityRole="button">
      <Ionicons name={icon} size={13} color={colors.purple} />
      <Text style={styles.editChipText}>{label}</Text>
    </Pressable>
  );
}

function Line({ label, value, muted, bold }: { label: string; value: string; muted?: boolean; bold?: boolean }) {
  return (
    <View style={styles.line}>
      <Text style={[styles.lineLabel, muted && { color: colors.muted, fontSize: 10.5 }]}>{label}</Text>
      <Text style={[styles.lineValue, muted && { color: colors.muted, fontSize: 11 }, bold && styles.lineValueBold]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.7, color: colors.ink, marginTop: 5 },
  sub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 7, maxWidth: 340 },
  quickEdits: { flexDirection: 'row', gap: 7, marginTop: 12, marginBottom: 16 },
  editChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.purpleTint, borderRadius: radii.pill, paddingVertical: 8 },
  editChipText: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.purple },
  deliveryCard: { borderRadius: radii.xl, padding: 14, marginBottom: 10 },
  deliveryHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  cardLabel: { fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.3, color: colors.mutedLight },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  deliveryName: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink },
  deliveryMeta: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.muted, marginTop: 2 },
  change: { fontFamily: fonts.bold, fontSize: 10, color: colors.purple },
  emailNote: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.mutedLight, marginTop: 9 },
  giftCard: { borderRadius: radii.xl, padding: 14 },
  giftHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  giftIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' },
  giftTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink },
  breakdown: { marginTop: 10 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  lineLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.inkSoft },
  lineValue: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.ink },
  lineValueBold: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.ink },
  totalDivider: { height: 1, backgroundColor: colors.line, marginVertical: 5 },
  recipientReceives: { fontFamily: fonts.medium, fontSize: 9, color: colors.success, marginTop: 8, backgroundColor: colors.successTint, borderRadius: radii.sm, padding: 8 },
  giftEmpty: { marginTop: 6, paddingVertical: 6 },
  giftEmptyTitle: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.inkSoft },
  giftEmptyBody: { fontFamily: fonts.regular, fontSize: 10, lineHeight: 15, color: colors.muted, marginTop: 3 },
  secureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 12 },
  secureText: { fontFamily: fonts.regular, fontSize: 9, color: colors.mutedLight },
});
