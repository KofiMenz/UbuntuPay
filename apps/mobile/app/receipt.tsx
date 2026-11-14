import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';

import { LogoMark } from '@/components/Logo';
import { IconButton, Screen } from '@/components/Screen';
import { Badge, Button, InfoBanner, Surface } from '@/components/ui';
import { MESSAGE_STATUS_META, NETWORKS } from '@/lib/constants';
import { formatDateTime, formatGHS, maskPhone } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, gradients, radii } from '@/theme';

export default function Receipt() {
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const { data, isDemo } = useApp();
  const transaction = data.transactions.find((item) => item.reference === ref);
  const message = data.messages.find((item) => item.id === transaction?.messageId);

  if (!transaction || !message) {
    return (
      <Screen>
        <Text style={styles.missingTitle}>Receipt not available</Text>
        <Text style={styles.missingBody}>We could not find this transaction on this device.</Text>
        <Button title="Back to transactions" onPress={() => router.replace('/transactions')} style={{ marginTop: 18 }} />
      </Screen>
    );
  }

  const statusMeta = MESSAGE_STATUS_META[message.status];
  const network = NETWORKS.find((item) => item.code === transaction.channel) ?? NETWORKS[0];
  const delivered = message.status === 'DELIVERED';

  const share = () => {
    void Share.share({
      message: [
        'UbuntuPay receipt (simulated)',
        `Reference: ${transaction.reference}`,
        `Amount paid: ${formatGHS(transaction.grossAmountPesewas)}`,
        `Gift: ${formatGHS(transaction.giftAmountPesewas)}`,
        `Recipient: ${message.recipient.fullName}`,
        `Delivery ref: ${message.deliveryReference ?? 'Pending'}`,
        'This receipt describes a demo simulation, not a real payment.',
      ].join('\n'),
    });
  };

  return (
    <Screen>
      <View style={styles.topRow}>
        <IconButton icon="close" onPress={() => router.replace('/(tabs)')} accessibilityLabel="Close receipt" />
        <Text style={styles.topTitle}>Payment confirmation</Text>
        <IconButton icon="share-outline" onPress={share} accessibilityLabel="Share receipt" />
      </View>

      <LinearGradient colors={gradients.purpleLift} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" style={styles.heroGlow} />
        <View pointerEvents="none" style={styles.heroRing} />
        <View style={styles.seal}>
          <Ionicons name={delivered ? 'checkmark-done' : 'checkmark'} size={28} color={colors.ink} />
        </View>
        <Text style={styles.heroEyebrow}>{delivered ? 'DELIVERED & CONFIRMED' : 'PAYMENT VERIFIED'}</Text>
        <Text style={styles.heroTitle}>{delivered ? 'Delivered with care.' : 'Your message is on its way.'}</Text>
        <Text style={styles.heroAmount}>{formatGHS(transaction.grossAmountPesewas)}</Text>
        <Text style={styles.heroRecipient}>for {message.recipient.fullName}</Text>
        {isDemo ? (
          <View style={styles.simPill}>
            <Ionicons name="flask" size={9} color={colors.ink} />
            <Text style={styles.simText}>SIMULATED TRANSACTION</Text>
          </View>
        ) : null}
        <Text style={styles.heroRef}>Payment ref · {transaction.reference}</Text>
      </LinearGradient>

      <Surface style={styles.deliveryCard} padded={false}>
        <View style={styles.deliveryHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardLabel}>DELIVERY REFERENCE</Text>
            <Text style={styles.deliveryRef}>{message.deliveryReference ?? 'Pending confirmation'}</Text>
          </View>
          <Badge label={statusMeta.label} tone={statusMeta.tone} />
        </View>
        <View style={styles.divider} />
        <View style={styles.deliveryRows}>
          <Row label="Recipient" value={`${message.recipient.fullName} · ${maskPhone(message.recipient.phone)}`} />
          <Row label="Network" value={network.name} />
          <Row label="Delivery channel" value="Private SMS link" />
          <Row label="Sent" value={message.sentAt ? formatDateTime(message.sentAt) : 'Waiting to send'} />
          <Row label={delivered ? 'Delivered' : 'Delivery'} value={delivered ? formatDateTime(message.deliveredAt) : 'Awaiting provider confirmation'} />
        </View>
        {!delivered ? (
          <Text style={styles.pendingNote}>We do not show “delivered” until a real delivery confirmation exists. You can follow progress on the tracking screen.</Text>
        ) : null}
      </Surface>

      <Surface style={styles.breakdown} padded={false}>
        <Text style={styles.cardLabel}>PAYMENT BREAKDOWN</Text>
        <Row label="Gift to recipient" value={formatGHS(transaction.giftAmountPesewas)} strong />
        <Row label="UbuntuPay commission (10%)" value={formatGHS(transaction.commissionPesewas)} />
        <Row label="Mobile money processing" value={formatGHS(transaction.processingFeePesewas)} />
        <View style={styles.divider} />
        <Row label="Total charged" value={formatGHS(transaction.grossAmountPesewas)} strong />
        <Row label="Net to recipient" value={formatGHS(transaction.netAmountPesewas)} />
        <Row label="Channel" value={network.name} />
        <Row label="Paid" value={transaction.paidAt ? formatDateTime(transaction.paidAt) : 'Not confirmed'} />
      </Surface>

      {isDemo ? (
        <InfoBanner
          tone="gold"
          icon="flask-outline"
          title="Demo receipt"
          body="This receipt documents a simulated Paystack mobile money transaction. No real funds moved and this is not a proof of payment."
          style={{ marginTop: 12 }}
        />
      ) : (
        <InfoBanner
          tone="blue"
          icon="shield-checkmark-outline"
          title="Server-verified payment"
          body="This confirmation was issued only after the UbuntuPay server verified the transaction with Paystack."
          style={{ marginTop: 12 }}
        />
      )}

      <Button title="Track this delivery" icon="navigate-outline" onPress={() => router.replace(`/message/${message.id}`)} style={{ marginTop: 18 }} />
      <Button title="View all transactions" variant="outline" onPress={() => router.replace('/transactions')} style={{ marginTop: 9 }} />
      <Button title="Back to home" variant="ghost" onPress={() => router.replace('/(tabs)')} style={{ marginTop: 2 }} />

      <View style={styles.footer}>
        <LogoMark size={24} />
        <Text style={styles.footerText}>UbuntuPay · A MindsEYE Cr8tive company</Text>
        <Text style={styles.footerSmall}>Send. Celebrate. Connect.</Text>
      </View>
    </Screen>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, strong && { color: colors.ink, fontFamily: fonts.semibold }]}>{label}</Text>
      <Text style={[styles.rowValue, strong && { fontSize: 13, fontFamily: fonts.extrabold }]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  topTitle: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.muted, letterSpacing: 0.4 },
  hero: { borderRadius: radii.xxl, padding: 20, alignItems: 'center', overflow: 'hidden' },
  heroGlow: { position: 'absolute', right: -60, top: -70, width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(246,185,0,0.15)' },
  heroRing: { position: 'absolute', left: -40, bottom: -110, width: 220, height: 220, borderRadius: 110, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  seal: { width: 66, height: 66, borderRadius: 33, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.35)' },
  heroEyebrow: { fontFamily: fonts.bold, fontSize: 7.5, letterSpacing: 1.5, color: 'rgba(255,255,255,0.5)', marginTop: 13 },
  heroTitle: { fontFamily: fonts.display, fontSize: 27, letterSpacing: -0.5, color: colors.white, marginTop: 4 },
  heroAmount: { fontFamily: fonts.display, fontSize: 38, letterSpacing: -1, color: colors.white, marginTop: 9 },
  heroRecipient: { fontFamily: fonts.regular, fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 1 },
  simPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.gold, borderRadius: radii.pill, paddingHorizontal: 8, paddingVertical: 4, marginTop: 11 },
  simText: { fontFamily: fonts.bold, fontSize: 6.5, letterSpacing: 0.9, color: colors.ink },
  heroRef: { fontFamily: 'monospace', fontSize: 8, color: 'rgba(255,255,255,0.4)', marginTop: 8 },
  deliveryCard: { borderRadius: radii.xl, padding: 15, marginTop: 14 },
  deliveryHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardLabel: { fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.3, color: colors.mutedLight, marginBottom: 6 },
  deliveryRef: { fontFamily: 'monospace', fontSize: 13, color: colors.ink, letterSpacing: 0.5 },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 10 },
  deliveryRows: { gap: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4, gap: 12 },
  rowLabel: { fontFamily: fonts.regular, fontSize: 10.5, color: colors.muted },
  rowValue: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.inkSoft, maxWidth: '62%', textAlign: 'right' },
  pendingNote: { fontFamily: fonts.regular, fontSize: 9, lineHeight: 14, color: colors.warning, backgroundColor: colors.goldTint, borderRadius: radii.sm, padding: 8, marginTop: 10 },
  breakdown: { borderRadius: radii.xl, padding: 15, marginTop: 10 },
  footer: { alignItems: 'center', marginTop: 22 },
  footerText: { fontFamily: fonts.medium, fontSize: 9, color: colors.muted, marginTop: 6 },
  footerSmall: { fontFamily: fonts.semibold, fontSize: 7.5, letterSpacing: 1, color: colors.goldDeep, marginTop: 2, textTransform: 'uppercase' },
  missingTitle: { fontFamily: fonts.display, fontSize: 28, color: colors.ink },
  missingBody: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 8 },
});
