import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PageHeader, Screen } from '@/components/Screen';
import { Avatar, Badge, Button, InfoBanner, Surface } from '@/components/ui';
import { NETWORKS, computeQuote } from '@/lib/constants';
import { errorMessage, formatGHS, formatPhone, isValidGift } from '@/lib/format';
import { openHostedCheckout } from '@/services/paymentFlow';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, gradients, radii, shadows } from '@/theme';

export default function Checkout() {
  const { draft, user, isDemo, paymentsSimulated, createPayment, refreshPayment } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const quote = computeQuote(draft.giftAmountPesewas);
  const network = NETWORKS.find((item) => item.code === draft.recipient?.network) ?? NETWORKS[0];
  const ready = Boolean(draft.recipient) && isValidGift(draft.giftAmountPesewas) && Boolean(draft.body.trim());
  const simulated = isDemo || paymentsSimulated;

  const pay = async () => {
    if (!ready) return;
    setError(null);
    setBusy(true);
    try {
      const bundle = await createPayment();
      if (bundle.payment.simulated) {
        router.replace(`/checkout-simulation?ref=${bundle.transaction.reference}`);
        return;
      }
      if (!bundle.payment.authorizationUrl) {
        throw new Error('The payment provider did not return a checkout link. Please try again.');
      }
      await openHostedCheckout({
        authorizationUrl: bundle.payment.authorizationUrl,
        reference: bundle.payment.reference,
        refresh: refreshPayment,
      });
      router.replace(`/processing?ref=${bundle.transaction.reference}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!ready) {
    return (
      <Screen>
        <PageHeader title="Checkout" onBack={() => router.back()} />
        <InfoBanner tone="gold" icon="alert-circle" title="Your message is not ready" body="A recipient, message and valid gift amount are needed before checkout." />
        <Button title="Finish my message" onPress={() => router.replace('/compose/message')} style={{ marginTop: 16 }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader title="Checkout" subtitle="Step 2 · Mobile money" onBack={() => router.back()} />

      <View style={styles.progress}>
        {['Amount', 'Payment', 'Delivered'].map((label, index) => (
          <View key={label} style={styles.progressItem}>
            <View style={[styles.progressDot, index <= 1 ? styles.progressDotActive : null]}>
              <Text style={index <= 1 ? styles.progressNum : styles.progressNumMuted}>{index + 1}</Text>
            </View>
            <Text style={[styles.progressLabel, index <= 1 && styles.progressLabelActive]}>{label}</Text>
          </View>
        ))}
      </View>

      <LinearGradient colors={gradients.purpleLift} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.payCard}>
        <View pointerEvents="none" style={styles.payGlow} />
        <View pointerEvents="none" style={styles.payRing} />
        <View style={styles.payTop}>
          <View style={styles.payBrand}>
            <Ionicons name="phone-portrait-outline" size={14} color={colors.gold} />
            <Text style={styles.payBrandText}>MOBILE MONEY</Text>
          </View>
          <Badge label={simulated ? 'SIMULATED' : 'PAYSTACK'} tone={simulated ? 'gold' : 'blue'} />
        </View>
        <Text style={styles.payLabel}>Total to pay</Text>
        <Text style={styles.payAmount}>{formatGHS(quote.totalChargedPesewas)}</Text>
        <View style={styles.payMeta}>
          <View style={styles.networkChip}>
            <View style={[styles.networkDot, { backgroundColor: network.color }]} />
            <Text style={styles.networkChipText}>{network.name}</Text>
          </View>
          <Text style={styles.payMerchant}>UbuntuPay · MindsEYE Cr8tive Ltd</Text>
        </View>
        <View style={styles.payDivider} />
        <View style={styles.payBottom}>
          <View style={{ flex: 1 }}>
            <Text style={styles.paySmall}>FROM</Text>
            <Text style={styles.payValue}>{formatPhone(user?.phone ?? '')}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.paySmall}>NETWORK</Text>
            <Text style={styles.payValue}>{network.name}</Text>
          </View>
          <Ionicons name="shield-checkmark" size={22} color={colors.gold} />
        </View>
      </LinearGradient>

      {error ? <InfoBanner tone="danger" icon="alert-circle" title="Payment could not start" body={error} style={{ marginTop: 14 }} /> : null}

      <Surface style={styles.summary} padded={false}>
        <Text style={styles.summaryLabel}>YOUR ORDER</Text>
        <View style={styles.summaryRow}>
          <Avatar name={draft.recipient!.fullName} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryName}>{draft.recipient!.fullName}</Text>
            <Text style={styles.summarySubject} numberOfLines={1}>{draft.subject}</Text>
          </View>
          <View style={styles.summaryAmountWrap}>
            <Text style={styles.summaryAmount}>{formatGHS(quote.giftAmountPesewas, { decimals: false })}</Text>
            <Text style={styles.summaryAmountLabel}>GIFT</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <Row label="Gift to recipient" value={formatGHS(quote.giftAmountPesewas)} />
        <Row label="Service fee (10%)" value={formatGHS(quote.commissionPesewas)} />
        <Row label="Processing (1.95%)" value={formatGHS(quote.processingFeePesewas)} />
        <View style={styles.divider} />
        <Row label="Total charged" value={formatGHS(quote.totalChargedPesewas)} total />
      </Surface>

      <View style={styles.assuranceRow}>
        <View style={styles.assurance}>
          <Ionicons name="lock-closed" size={13} color={colors.success} />
          <Text style={styles.assuranceText}>Encrypted</Text>
        </View>
        <View style={styles.assurance}>
          <Ionicons name="server-outline" size={13} color={colors.success} />
          <Text style={styles.assuranceText}>Server-verified</Text>
        </View>
        <View style={styles.assurance}>
          <Ionicons name="refresh-outline" size={13} color={colors.success} />
          <Text style={styles.assuranceText}>Refund-ready</Text>
        </View>
      </View>

      <InfoBanner
        tone={simulated ? 'gold' : 'blue'}
        icon={simulated ? 'flask-outline' : 'shield-checkmark-outline'}
        title={simulated ? 'This is a simulated checkout' : 'Verified before delivery'}
        body={
          simulated
            ? 'Approving records a labelled simulated payment. No real money moves, and the message is released only after that confirmation is recorded.'
            : 'Your message is released only after Paystack confirms the transaction server-side. Client-side approval alone is never trusted.'
        }
        style={{ marginTop: 14 }}
      />

      <Button
        title={`Pay ${formatGHS(quote.totalChargedPesewas)}`}
        icon="lock-closed"
        onPress={pay}
        loading={busy}
        disabled={busy}
        style={{ marginTop: 18 }}
      />
      <Text style={styles.terms}>
        By paying you agree to the UbuntuPay Terms. The recipient receives the full gift amount; fees are shown above.
      </Text>

      <View style={styles.secureFooter}>
        <Ionicons name="shield-checkmark-outline" size={12} color={colors.mutedLight} />
        <Text style={styles.secureText}>A unique reference is created for every attempt. Failed payments are never marked as successful.</Text>
      </View>
    </Screen>
  );
}

function Row({ label, value, total }: { label: string; value: string; total?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, total && styles.rowLabelTotal]}>{label}</Text>
      <Text style={[styles.rowValue, total && styles.rowValueTotal]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  progressItem: { flex: 1 },
  progressDot: { width: 23, height: 23, borderRadius: 12, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  progressDotActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  progressNum: { fontFamily: fonts.bold, fontSize: 10, color: colors.white },
  progressNumMuted: { fontFamily: fonts.bold, fontSize: 10, color: colors.mutedLight },
  progressLabel: { fontFamily: fonts.medium, fontSize: 9, color: colors.mutedLight, marginTop: 4 },
  progressLabelActive: { color: colors.ink, fontFamily: fonts.semibold },
  payCard: { borderRadius: radii.xxl, padding: 19, overflow: 'hidden', ...shadows.lifted },
  payGlow: { position: 'absolute', right: -60, top: -70, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(246,185,0,0.14)' },
  payRing: { position: 'absolute', right: -20, bottom: -90, width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  payTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  payBrand: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  payBrandText: { fontFamily: fonts.bold, fontSize: 7.5, letterSpacing: 1.4, color: 'rgba(255,255,255,0.62)' },
  payLabel: { fontFamily: fonts.medium, fontSize: 10, letterSpacing: 1.1, textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)', marginTop: 18 },
  payAmount: { fontFamily: fonts.display, fontSize: 43, lineHeight: 50, letterSpacing: -1.2, color: colors.white, marginTop: 2 },
  payMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  networkChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.pill },
  networkDot: { width: 6, height: 6, borderRadius: 3 },
  networkChipText: { fontFamily: fonts.semibold, fontSize: 8.5, color: colors.white },
  payMerchant: { fontFamily: fonts.regular, fontSize: 8, color: 'rgba(255,255,255,0.38)' },
  payDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: 14 },
  payBottom: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  paySmall: { fontFamily: fonts.bold, fontSize: 6.5, letterSpacing: 1.1, color: 'rgba(255,255,255,0.4)' },
  payValue: { fontFamily: fonts.semibold, fontSize: 10, color: 'rgba(255,255,255,0.85)', marginTop: 3 },
  summary: { borderRadius: radii.xl, padding: 15, marginTop: 14 },
  summaryLabel: { fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.3, color: colors.mutedLight, marginBottom: 10 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryName: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink },
  summarySubject: { fontFamily: fonts.regular, fontSize: 10, color: colors.muted, marginTop: 2 },
  summaryAmountWrap: { alignItems: 'flex-end' },
  summaryAmount: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.ink },
  summaryAmountLabel: { fontFamily: fonts.bold, fontSize: 6.5, letterSpacing: 1.1, color: colors.mutedLight, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 3.5 },
  rowLabel: { fontFamily: fonts.regular, fontSize: 10.5, color: colors.muted },
  rowLabelTotal: { fontFamily: fonts.bold, color: colors.ink, fontSize: 12 },
  rowValue: { fontFamily: fonts.medium, fontSize: 11, color: colors.inkSoft },
  rowValueTotal: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.ink },
  assuranceRow: { flexDirection: 'row', gap: 7, marginTop: 12 },
  assurance: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.successTint, borderRadius: radii.sm, paddingVertical: 7 },
  assuranceText: { fontFamily: fonts.semibold, fontSize: 8, color: colors.success },
  terms: { fontFamily: fonts.regular, fontSize: 8.5, lineHeight: 13, color: colors.mutedLight, textAlign: 'center', marginTop: 11, paddingHorizontal: 10 },
  secureFooter: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, justifyContent: 'center', marginTop: 16 },
  secureText: { flex: 1, fontFamily: fonts.regular, fontSize: 8.5, lineHeight: 13, color: colors.mutedLight, textAlign: 'center' },
});
