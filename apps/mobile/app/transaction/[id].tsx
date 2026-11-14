import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { IconButton, Screen } from '@/components/Screen';
import { Avatar, Badge, Button, InfoBanner, Surface } from '@/components/ui';
import { MESSAGE_STATUS_META, NETWORKS, TRANSACTION_STATUS_META } from '@/lib/constants';
import { showConfirm } from '@/lib/dialogs';
import { formatDateTime, formatGHS } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, gradients, radii } from '@/theme';

export default function TransactionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useApp();
  const transaction = data.transactions.find((item) => item.id === id);

  if (!transaction) {
    return (
      <Screen>
        <Text style={styles.missingTitle}>Transaction not found</Text>
        <Text style={styles.missingBody}>This record may no longer exist on this device.</Text>
        <Button title="Back to history" onPress={() => router.replace('/transactions')} style={{ marginTop: 18 }} />
      </Screen>
    );
  }

  const message = data.messages.find((item) => item.id === transaction.messageId);
  const meta = TRANSACTION_STATUS_META[transaction.status];
  const network = NETWORKS.find((item) => item.code === transaction.channel) ?? NETWORKS[0];
  const success = transaction.status === 'SUCCESS';
  const failed = transaction.status === 'FAILED';
  const messageMeta = message ? MESSAGE_STATUS_META[message.status] : null;

  const share = () => {
    void Share.share({
      message: [
        'UbuntuPay transaction',
        `Reference: ${transaction.reference}`,
        `Status: ${meta.label}`,
        `Total: ${formatGHS(transaction.grossAmountPesewas)}`,
        `Gift: ${formatGHS(transaction.giftAmountPesewas)}`,
        `Commission: ${formatGHS(transaction.commissionPesewas)}`,
        `Processing: ${formatGHS(transaction.processingFeePesewas)}`,
        transaction.isSimulated ? 'This record is a simulation, not a real payment.' : '',
      ].join('\n'),
    });
  };

  const requestRefund = () => {
    showConfirm({
      title: 'Request a refund',
      message: 'Refund requests are reviewed by our support team against the delivery status. You will be asked for your reference next.',
      confirmLabel: 'Contact support',
      onConfirm: () => router.push('/support'),
    });
  };

  return (
    <Screen>
      <View style={styles.topRow}>
        <IconButton icon="arrow-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/transactions'))} accessibilityLabel="Go back" />
        <Text style={styles.topTitle}>Transaction record</Text>
        <IconButton icon="share-outline" onPress={share} accessibilityLabel="Share transaction" />
      </View>

      <LinearGradient colors={success ? gradients.purpleLift : ['#2A0756', '#5C3A6E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" style={styles.heroGlow} />
        <View style={styles.heroTop}>
          <View style={[styles.statusIcon, failed && { backgroundColor: 'rgba(200,55,74,0.25)' }]}>
            <Ionicons name={success ? 'checkmark' : failed ? 'close' : 'time-outline'} size={21} color={success ? colors.ink : colors.white} />
          </View>
          <Badge label={meta.label} tone={meta.tone} />
        </View>
        <Text style={styles.heroLabel}>{success ? 'PAYMENT RECEIVED' : failed ? 'PAYMENT NOT COMPLETED' : 'PAYMENT PENDING'}</Text>
        <Text style={styles.heroAmount}>{formatGHS(transaction.grossAmountPesewas)}</Text>
        {message ? <Text style={styles.heroRecipient}>for {message.recipient.fullName}</Text> : null}
        <View style={styles.heroRefRow}>
          <Text style={styles.heroRef}>{transaction.reference}</Text>
          {transaction.isSimulated ? (
            <View style={styles.simPill}>
              <Ionicons name="flask" size={8} color={colors.ink} />
              <Text style={styles.simText}>SIMULATED</Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>

      {failed ? (
        <InfoBanner tone="danger" icon="alert-circle" title="No fee was charged" body={transaction.failureReason ?? 'The mobile money payment was declined. No message was released.'} style={{ marginTop: 12 }} />
      ) : null}

      {message ? (
        <Pressable onPress={() => router.push(`/message/${message.id}`)} style={styles.messageCard} accessibilityRole="button">
          <Avatar name={message.recipient.fullName} size={42} />
          <View style={{ flex: 1 }}>
            <Text style={styles.messageName}>{message.recipient.fullName}</Text>
            <Text style={styles.messageSubject} numberOfLines={1}>{message.subject}</Text>
            {messageMeta ? <Badge label={messageMeta.label} tone={messageMeta.tone} style={{ marginTop: 5 }} /> : null}
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.mutedLight} />
        </Pressable>
      ) : null}

      <Surface style={styles.breakdown} padded={false}>
        <Text style={styles.cardLabel}>AMOUNT BREAKDOWN</Text>
        <Row label="Gift to recipient" value={formatGHS(transaction.giftAmountPesewas)} strong />
        <Row label="UbuntuPay commission" value={formatGHS(transaction.commissionPesewas)} />
        <Row label="Mobile money processing" value={formatGHS(transaction.processingFeePesewas)} />
        <View style={styles.divider} />
        <Row label="Total charged" value={formatGHS(transaction.grossAmountPesewas)} strong />
        <Row label="Net to recipient" value={formatGHS(transaction.netAmountPesewas)} />
      </Surface>

      <Surface style={styles.details} padded={false}>
        <Text style={styles.cardLabel}>PAYMENT DETAILS</Text>
        <Row label="Status" value={meta.label} />
        <Row label="Channel" value={network.name} />
        <Row label="Reference" value={transaction.reference} mono />
        <Row label="Paystack reference" value={transaction.paystackReference ?? 'Assigned on live verification'} mono />
        <Row label="Created" value={formatDateTime(transaction.createdAt)} />
        <Row label="Paid" value={transaction.paidAt ? formatDateTime(transaction.paidAt) : 'Not confirmed'} />
        <Row label="Currency" value="Ghana Cedis (GHS)" />
        <Row label="Environment" value={transaction.isSimulated ? 'Simulation (no real funds)' : 'Live Paystack'} />
      </Surface>

      {success ? (
        <View style={styles.refundCard}>
          <View style={styles.refundIcon}>
            <Ionicons name="refresh-outline" size={17} color={colors.purple} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.refundTitle}>Need a refund?</Text>
            <Text style={styles.refundBody}>If delivery failed after payment, support can review a refund against this reference.</Text>
          </View>
          <Pressable onPress={requestRefund} style={styles.refundButton} accessibilityRole="button">
            <Text style={styles.refundButtonText}>Request</Text>
          </Pressable>
        </View>
      ) : null}

      {failed && message ? (
        <Button title="Try payment again" icon="refresh" onPress={() => router.push(`/message/${message.id}`)} style={{ marginTop: 14 }} />
      ) : null}

      {message ? (
        <Button
          title="Open delivery tracking"
          icon="navigate-outline"
          variant={failed ? 'outline' : 'primary'}
          onPress={() => router.push(`/message/${message.id}`)}
          style={{ marginTop: failed ? 9 : 16 }}
        />
      ) : null}
      <Button title="Back to transactions" variant="ghost" onPress={() => router.replace('/transactions')} style={{ marginTop: 2 }} />

      <Text style={styles.footer}>Reference records are immutable. Contact support with this reference for any dispute.</Text>
    </Screen>
  );
}

function Row({ label, value, mono, strong }: { label: string; value: string; mono?: boolean; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, mono && styles.mono, strong && styles.strong]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  topTitle: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.muted, letterSpacing: 0.4 },
  hero: { borderRadius: radii.xxl, padding: 18, overflow: 'hidden' },
  heroGlow: { position: 'absolute', right: -50, top: -60, width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(246,185,0,0.13)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  heroLabel: { fontFamily: fonts.bold, fontSize: 7.5, letterSpacing: 1.4, color: 'rgba(255,255,255,0.5)', marginTop: 16 },
  heroAmount: { fontFamily: fonts.display, fontSize: 38, letterSpacing: -1, color: colors.white, marginTop: 2 },
  heroRecipient: { fontFamily: fonts.regular, fontSize: 10.5, color: 'rgba(255,255,255,0.55)', marginTop: 1 },
  heroRefRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingTop: 11, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
  heroRef: { fontFamily: 'monospace', fontSize: 9.5, color: 'rgba(255,255,255,0.8)' },
  simPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.gold, borderRadius: radii.pill, paddingHorizontal: 6, paddingVertical: 3 },
  simText: { fontFamily: fonts.bold, fontSize: 5.8, letterSpacing: 0.7, color: colors.ink },
  messageCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, padding: 12, marginTop: 12 },
  messageName: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  messageSubject: { fontFamily: fonts.regular, fontSize: 10, color: colors.muted, marginTop: 2 },
  breakdown: { borderRadius: radii.xl, padding: 14, marginTop: 12 },
  details: { borderRadius: radii.xl, padding: 14, marginTop: 10 },
  cardLabel: { fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.3, color: colors.mutedLight, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4, gap: 10 },
  rowLabel: { fontFamily: fonts.regular, fontSize: 10.5, color: colors.muted },
  rowValue: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.inkSoft, maxWidth: '60%', textAlign: 'right' },
  mono: { fontFamily: 'monospace', fontSize: 8.5 },
  strong: { fontFamily: fonts.extrabold, fontSize: 13, color: colors.ink },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 6 },
  refundCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.purpleTint, borderRadius: radii.lg, padding: 12, marginTop: 12 },
  refundIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  refundTitle: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.ink },
  refundBody: { fontFamily: fonts.regular, fontSize: 9, lineHeight: 13, color: colors.muted, marginTop: 2 },
  refundButton: { backgroundColor: colors.purple, borderRadius: radii.pill, paddingHorizontal: 12, paddingVertical: 7 },
  refundButtonText: { fontFamily: fonts.bold, fontSize: 9, color: colors.white },
  footer: { fontFamily: fonts.regular, fontSize: 8.5, lineHeight: 13, color: colors.mutedLight, textAlign: 'center', marginTop: 16 },
  missingTitle: { fontFamily: fonts.display, fontSize: 28, color: colors.ink },
  missingBody: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 8 },
});
