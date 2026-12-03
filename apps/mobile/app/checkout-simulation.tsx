import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/Logo';
import { Button } from '@/components/ui';
import { NETWORKS } from '@/lib/constants';
import { formatGHS, formatDateTime, formatPhone } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'] as const;

export default function CheckoutSimulation() {
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const { data, user, authorizeSimulatedPayment, failSimulatedPayment } = useApp();
  const insets = useSafeAreaInsets();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [declined, setDeclined] = useState<string | null>(null);

  const transaction = data.transactions.find((item) => item.reference === ref);
  const message = data.messages.find((item) => item.id === transaction?.messageId);
  const network = NETWORKS.find((item) => item.code === transaction?.channel) ?? NETWORKS[0];

  const press = (key: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    if (key === 'back') {
      setPin((current) => current.slice(0, -1));
      return;
    }
    if (pin.length < 4) setPin((current) => `${current}${key}`);
  };

  const approve = async () => {
    if (!transaction || pin.length < 4) return;
    setBusy(true);
    try {
      await authorizeSimulatedPayment(transaction.reference);
      router.replace(`/processing?ref=${transaction.reference}`);
    } finally {
      setBusy(false);
    }
  };

  const decline = async () => {
    if (!transaction) return;
    await failSimulatedPayment(transaction.reference, 'Declined by the payer in the simulated mobile money prompt.');
    setDeclined('You declined the simulated request. No money moved and no message was released.');
  };

  if (!transaction) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
        <StatusBar style="light" />
        <Text style={styles.fallbackTitle}>Payment request not found</Text>
        <Text style={styles.fallbackBody}>This reference is no longer available. Start again from your message.</Text>
        <Button title="Back to my messages" onPress={() => router.replace('/(tabs)/messages')} style={{ marginTop: 20 }} />
      </View>
    );
  }

  if (declined) {
    return (
      <LinearGradient colors={['#2A0756', '#4B0C91']} style={[styles.root, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 24 }]}>
        <StatusBar style="light" />
        <View style={styles.declineBadge}>
          <Ionicons name="close" size={30} color={colors.white} />
        </View>
        <Text style={styles.declineTitle}>Simulated payment{'\n'}declined.</Text>
        <Text style={styles.declineBody}>{declined}</Text>
        <View style={styles.declineCard}>
          <InfoRow label="Reference" value={transaction.reference} mono />
          <InfoRow label="Amount" value={formatGHS(transaction.grossAmountPesewas)} />
          <InfoRow label="Status" value="FAILED · no fee charged" danger />
        </View>
        <Button title="Try the simulation again" icon="refresh" onPress={() => { setDeclined(null); setPin(''); }} style={{ marginTop: 22 }} />
        <Pressable onPress={() => router.replace(`/message/${transaction.messageId}`)} style={styles.secondary} accessibilityRole="button">
          <Text style={styles.secondaryText}>View this message</Text>
        </Pressable>
        <Pressable onPress={() => router.replace('/(tabs)')} style={styles.tertiary} accessibilityRole="button">
          <Text style={styles.tertiaryText}>Back to home</Text>
        </Pressable>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#1A0436', '#2A0756', '#4B0C91']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.root}>
      <StatusBar style="light" />
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.replace(`/message/${transaction.messageId}`)} style={styles.closeButton} accessibilityLabel="Cancel payment">
          <Ionicons name="close" size={20} color={colors.white} />
        </Pressable>
        <View style={styles.demoPill}>
          <Ionicons name="flask" size={10} color={colors.ink} />
          <Text style={styles.demoPillText}>SIMULATION · NO REAL MONEY</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <LogoMark size={38} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.brandName}>UbuntuPay</Text>
            <Text style={styles.brandMerchant}>MindsEYE Cr8tive Ltd · Accra</Text>
          </View>
          <View style={[styles.networkChip, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
            <View style={[styles.networkDot, { backgroundColor: network.color }]} />
            <Text style={styles.networkText}>{network.name}</Text>
          </View>
        </View>

        <Text style={styles.amountLabel}>PAYMENT REQUEST</Text>
        <Text style={styles.amount}>{formatGHS(transaction.grossAmountPesewas)}</Text>
        <Text style={styles.amountTo}>to {message?.recipient.fullName ?? 'your recipient'}</Text>

        <View style={styles.detailCard}>
          <InfoRow label="From" value={formatPhone(user?.phone ?? '')} />
          <InfoRow label="Gift" value={formatGHS(transaction.giftAmountPesewas)} />
          <InfoRow label="Fees" value={formatGHS(transaction.commissionPesewas + transaction.processingFeePesewas)} />
          <InfoRow label="Reference" value={transaction.reference} mono />
          <InfoRow label="Initiated" value={formatDateTime(transaction.createdAt)} last />
        </View>

        <Text style={styles.pinLabel}>ENTER YOUR 4-DIGIT PIN</Text>
        <View style={styles.pinRow}>
          {[0, 1, 2, 3].map((index) => (
            <View key={index} style={[styles.pinBox, pin.length > index && styles.pinBoxFilled]}>
              <Text style={styles.pinDot}>{pin.length > index ? '•' : ''}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.pinHint}>Any 4 digits work. This prompt is a labelled simulation.</Text>

        <View style={styles.keypad}>
          {KEYS.map((key, index) =>
            key === '' ? (
              <View key={`blank-${index}`} style={styles.key} />
            ) : (
              <Pressable
                key={key}
                onPress={() => press(key)}
                disabled={busy}
                style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
                accessibilityRole="button"
                accessibilityLabel={key === 'back' ? 'Delete digit' : `Digit ${key}`}
              >
                {key === 'back' ? (
                  <Ionicons name="backspace-outline" size={21} color={colors.white} />
                ) : (
                  <Text style={styles.keyText}>{key}</Text>
                )}
              </Pressable>
            ),
          )}
        </View>

        <Button
          title={busy ? 'Verifying with UbuntuPay…' : 'Approve simulated payment'}
          icon="lock-closed"
          onPress={approve}
          loading={busy}
          disabled={pin.length < 4 || busy}
        />
        <Pressable onPress={decline} style={styles.declineLink} accessibilityRole="button">
          <Text style={styles.declineLinkText}>Simulate a declined payment</Text>
        </Pressable>

        <View style={styles.verifyRow}>
          <Ionicons name="server-outline" size={12} color="rgba(255,255,255,0.45)" />
          <Text style={styles.verifyText}>In production, this approval returns a Paystack reference that the UbuntuPay server verifies before any message is released.</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

function InfoRow({ label, value, mono, danger, last }: { label: string; value: string; mono?: boolean; danger?: boolean; last?: boolean }) {
  return (
    <View style={[styles.infoRow, last && { borderBottomWidth: 0 }]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, mono && styles.infoMono, danger && { color: colors.danger }]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 22 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 6 },
  closeButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  demoPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.gold, borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 5 },
  demoPillText: { fontFamily: fonts.bold, fontSize: 6.8, letterSpacing: 0.8, color: colors.ink },
  content: { flex: 1, paddingTop: 12 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 42, height: 42, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  brandName: { fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  brandMerchant: { fontFamily: fonts.regular, fontSize: 8.5, color: 'rgba(255,255,255,0.45)', marginTop: 1 },
  networkChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.pill },
  networkDot: { width: 5, height: 5, borderRadius: 3 },
  networkText: { fontFamily: fonts.semibold, fontSize: 8, color: colors.white },
  amountLabel: { fontFamily: fonts.bold, fontSize: 7.5, letterSpacing: 1.5, color: 'rgba(255,255,255,0.45)', marginTop: 22 },
  amount: { fontFamily: fonts.display, fontSize: 45, lineHeight: 52, letterSpacing: -1.3, color: colors.white, marginTop: 2 },
  amountTo: { fontFamily: fonts.regular, fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 1 },
  detailCard: { backgroundColor: 'rgba(10,3,22,0.25)', borderRadius: radii.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 12, marginTop: 14 },
  infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  infoLabel: { fontFamily: fonts.regular, fontSize: 9.5, color: 'rgba(255,255,255,0.45)' },
  infoValue: { fontFamily: fonts.medium, fontSize: 9.5, color: 'rgba(255,255,255,0.9)', maxWidth: '65%' },
  infoMono: { fontFamily: 'monospace', fontSize: 8.5 },
  pinLabel: { fontFamily: fonts.bold, fontSize: 7.5, letterSpacing: 1.5, color: 'rgba(255,255,255,0.45)', textAlign: 'center', marginTop: 16 },
  pinRow: { flexDirection: 'row', justifyContent: 'center', gap: 13, marginTop: 10 },
  pinBox: { width: 48, height: 52, borderRadius: 12, borderWidth: 1.4, borderColor: 'rgba(255,255,255,0.22)', backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  pinBoxFilled: { borderColor: colors.gold, backgroundColor: 'rgba(246,185,0,0.12)' },
  pinDot: { fontFamily: fonts.bold, fontSize: 24, color: colors.white, marginTop: -3 },
  pinHint: { fontFamily: fonts.regular, fontSize: 8.5, color: 'rgba(255,255,255,0.35)', textAlign: 'center', marginTop: 8 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 12, marginBottom: 14 },
  key: { width: '30%', height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  keyPressed: { backgroundColor: 'rgba(246,185,0,0.2)' },
  keyText: { fontFamily: fonts.semibold, fontSize: 18, color: colors.white },
  declineLink: { alignItems: 'center', paddingVertical: 12 },
  declineLinkText: { fontFamily: fonts.medium, fontSize: 10.5, color: 'rgba(255,255,255,0.5)' },
  verifyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, justifyContent: 'center', marginBottom: 18 },
  verifyText: { flex: 1, fontFamily: fonts.regular, fontSize: 8, lineHeight: 12, color: 'rgba(255,255,255,0.35)', textAlign: 'center' },
  fallbackTitle: { fontFamily: fonts.display, fontSize: 28, color: colors.white },
  fallbackBody: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 19, color: 'rgba(255,255,255,0.55)', marginTop: 8 },
  declineBadge: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  declineTitle: { fontFamily: fonts.display, fontSize: 32, lineHeight: 37, color: colors.white, marginTop: 18 },
  declineBody: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 19, color: 'rgba(255,255,255,0.58)', marginTop: 9 },
  declineCard: { backgroundColor: 'rgba(10,3,22,0.25)', borderRadius: radii.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 12, marginTop: 20 },
  secondary: { alignItems: 'center', paddingVertical: 14 },
  secondaryText: { fontFamily: fonts.semibold, fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  tertiary: { alignItems: 'center', paddingVertical: 5 },
  tertiaryText: { fontFamily: fonts.medium, fontSize: 10.5, color: 'rgba(255,255,255,0.4)' },
});
