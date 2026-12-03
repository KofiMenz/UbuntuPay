import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/Logo';
import { Button } from '@/components/ui';
import { formatGHS } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';

export default function Processing() {
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const { data, isDemo, paymentsSimulated, advanceSimulatedDelivery, refreshPayment } = useApp();
  const insets = useSafeAreaInsets();

  const transaction = data.transactions.find((item) => item.reference === ref);
  const message = data.messages.find((item) => item.id === transaction?.messageId);
  const status = message?.status ?? 'PAYMENT_CONFIRMED';
  const simulated = isDemo || paymentsSimulated;

  useEffect(() => {
    if (!message || !transaction) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let interval: ReturnType<typeof setInterval> | null = null;

    if (!isDemo) {
      interval = setInterval(() => {
        void refreshPayment(transaction.reference).catch(() => undefined);
      }, 4000);
    }

    if (isDemo) {
      if (message.status === 'PAYMENT_CONFIRMED') {
        timers.push(setTimeout(() => void advanceSimulatedDelivery(message.id, 'PROCESSING'), 1300));
      } else if (message.status === 'PROCESSING') {
        timers.push(setTimeout(() => void advanceSimulatedDelivery(message.id, 'SENT'), 1600));
      } else if (message.status === 'SENT') {
        timers.push(setTimeout(() => void advanceSimulatedDelivery(message.id, 'DELIVERED'), 1700));
      } else if (message.status === 'DELIVERED') {
        timers.push(setTimeout(() => router.replace(`/receipt?ref=${transaction.reference}`), 1500));
      }
    } else if (simulated && message.status === 'SENT') {
      timers.push(setTimeout(() => void advanceSimulatedDelivery(message.id, 'DELIVERED').catch(() => undefined), 2200));
    } else if (message.status === 'DELIVERED') {
      timers.push(setTimeout(() => router.replace(`/receipt?ref=${transaction.reference}`), 1500));
    }

    return () => {
      timers.forEach(clearTimeout);
      if (interval) clearInterval(interval);
    };
  }, [isDemo, simulated, message?.id, message?.status, transaction?.reference, advanceSimulatedDelivery, refreshPayment, message, transaction]);

  const stage = ['PAYMENT_CONFIRMED', 'PROCESSING', 'SENT', 'DELIVERED'].indexOf(status);
  const activeStage = Math.max(stage, 0);
  const delivered = status === 'DELIVERED';

  useEffect(() => {
    if (delivered) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
  }, [delivered]);

  const steps = [
    { label: 'Payment verified server-side', hint: simulated ? 'Paystack confirmation (simulated)' : 'Paystack confirmation verified' },
    { label: 'Preparing your message', hint: 'Design, words and media bundled' },
    { label: 'Notifying your recipient', hint: 'Private SMS link dispatched' },
    { label: 'Delivery confirmed', hint: 'Provider receipt received' },
  ];

  const titles = [
    'Payment\nconfirmed.',
    'Preparing your\nmessage.',
    'Sending the\nSMS link.',
    'Delivered\nwith care.',
  ];

  if (!message || !transaction) {
    return (
      <LinearGradient colors={['#2A0756', '#4B0C91']} style={[styles.root, { paddingTop: insets.top + 30 }]}>
        <StatusBar style="light" />
        <Text style={styles.title}>We could not find this payment.</Text>
        <Button title="Back to messages" onPress={() => router.replace('/(tabs)/messages')} style={{ marginTop: 20 }} />
      </LinearGradient>
    );
  }

  if (message.status === 'FAILED') {
    return (
      <LinearGradient colors={['#2A0756', '#4B0C91']} style={[styles.root, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 24 }]}>
        <StatusBar style="light" />
        <View style={styles.failedBadge}>
          <Ionicons name="close" size={30} color={colors.white} />
        </View>
        <Text style={styles.title}>Payment not{'\n'}completed.</Text>
        <Text style={styles.body}>
          {message.failureReason ?? 'The mobile money payment was not completed. No fee was charged and no message was sent.'}
        </Text>
        <View style={styles.failedCard}>
          <View style={styles.referenceRow}>
            <Text style={styles.referenceLabel}>PAYMENT REF</Text>
            <Text style={styles.referenceValue}>{transaction.reference}</Text>
          </View>
          <View style={styles.referenceRow}>
            <Text style={styles.referenceLabel}>AMOUNT</Text>
            <Text style={styles.referenceValue}>{formatGHS(transaction.grossAmountPesewas)}</Text>
          </View>
          <View style={styles.referenceRow}>
            <Text style={styles.referenceLabel}>STATUS</Text>
            <Text style={styles.referenceValue}>FAILED · no fee charged</Text>
          </View>
        </View>
        <Button title="View this message" onPress={() => router.replace(`/message/${message.id}`)} style={{ marginTop: 'auto' }} />
        <Pressable onPress={() => router.replace('/(tabs)')} style={styles.failedLink} accessibilityRole="button">
          <Text style={styles.failedLinkText}>Back to home</Text>
        </Pressable>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#1A0436', '#2A0756', '#4B0C91']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.root}>
      <StatusBar style="light" />
      <View pointerEvents="none" style={styles.glow} />
      <View style={[styles.content, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.brandRow}>
          <LogoMark size={34} />
          <Text style={styles.brandName}>UbuntuPay</Text>
          <View style={styles.simPill}>
            <View style={styles.simDot} />
            <Text style={styles.simText}>{simulated ? 'SIMULATED' : 'VERIFIED'}</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={[styles.heroRing, delivered && { borderColor: 'rgba(246,185,0,0.65)' }]}>
            <View style={styles.heroInner}>
              {delivered ? (
                <Ionicons name="checkmark" size={42} color={colors.ink} />
              ) : (
                <ActivityIndicator color={colors.gold} size="large" />
              )}
            </View>
          </View>
          <Text style={styles.amount}>{formatGHS(transaction.grossAmountPesewas)}</Text>
          <Text style={styles.recipient}>for {message.recipient.fullName}</Text>
        </View>

        <Text style={styles.title}>{titles[Math.min(activeStage, 3)]}</Text>
        <Text style={styles.body}>
          {delivered
            ? simulated
              ? 'The delivery simulator recorded receipt. Every step is on your tracking timeline.'
              : 'The delivery provider confirmed receipt. Every step is recorded on your tracking timeline.'
            : 'Please keep this screen open. Payment was verified before your message entered delivery.'}
        </Text>

        <View style={styles.timeline}>
          {steps.map((step, index) => {
            const done = index <= activeStage;
            const current = index === activeStage && !delivered;
            return (
              <View key={step.label} style={styles.stepRow}>
                <View style={styles.stepRail}>
                  <View style={[styles.stepDot, done && styles.stepDotDone]}>
                    {done ? (
                      <Ionicons name={index === 3 ? 'checkmark-done' : 'checkmark'} size={11} color={colors.ink} />
                    ) : current ? (
                      <ActivityIndicator size="small" color={colors.gold} />
                    ) : (
                      <View style={styles.stepDotEmpty} />
                    )}
                  </View>
                  {index < steps.length - 1 ? <View style={[styles.stepLine, index < activeStage && styles.stepLineDone]} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: 18 }}>
                  <Text style={[styles.stepLabel, done && styles.stepLabelDone]}>{step.label}</Text>
                  <Text style={styles.stepHint}>{step.hint}</Text>
                </View>
                {done ? <Ionicons name="checkmark-circle" size={15} color={colors.gold} /> : null}
              </View>
            );
          })}
        </View>

        <View style={styles.footer}>
          <View style={styles.referenceRow}>
            <Text style={styles.referenceLabel}>PAYMENT REF</Text>
            <Text style={styles.referenceValue}>{transaction.reference}</Text>
          </View>
          {delivered ? (
            <Button title="View receipt" iconRight="arrow-forward" onPress={() => router.replace(`/receipt?ref=${transaction.reference}`)} />
          ) : (
            <View style={styles.waiting}>
              <Ionicons name="information-circle-outline" size={13} color="rgba(255,255,255,0.45)" />
              <Text style={styles.waitingText}>Delivered is shown only after a delivery confirmation is recorded.</Text>
            </View>
          )}
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24 },
  glow: { position: 'absolute', top: -100, right: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(246,185,0,0.11)' },
  content: { flex: 1 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandName: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  simPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radii.pill, paddingHorizontal: 8, paddingVertical: 4 },
  simDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.gold },
  simText: { fontFamily: fonts.bold, fontSize: 6.8, letterSpacing: 1, color: 'rgba(255,255,255,0.75)' },
  hero: { alignItems: 'center', marginTop: 36 },
  heroRing: { width: 104, height: 104, borderRadius: 52, borderWidth: 1.5, borderColor: 'rgba(246,185,0,0.28)', alignItems: 'center', justifyContent: 'center' },
  heroInner: { width: 78, height: 78, borderRadius: 39, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  amount: { fontFamily: fonts.display, fontSize: 34, letterSpacing: -0.8, color: colors.white, marginTop: 18 },
  recipient: { fontFamily: fonts.regular, fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  title: { fontFamily: fonts.display, fontSize: 31, lineHeight: 35, letterSpacing: -0.7, color: colors.white, marginTop: 22 },
  failedBadge: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  failedCard: { backgroundColor: 'rgba(10,3,22,0.3)', borderRadius: radii.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', padding: 14, marginTop: 22 },
  failedLink: { alignItems: 'center', paddingVertical: 12 },
  failedLinkText: { fontFamily: fonts.medium, fontSize: 11, color: 'rgba(255,255,255,0.5)' },
  body: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 18, color: 'rgba(255,255,255,0.52)', marginTop: 8, maxWidth: 340 },
  timeline: { marginTop: 22 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepRail: { alignItems: 'center', width: 22 },
  stepDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  stepDotDone: { backgroundColor: colors.gold, borderColor: colors.gold },
  stepDotEmpty: { width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)' },
  stepLine: { width: 1.5, flex: 1, minHeight: 26, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 2 },
  stepLineDone: { backgroundColor: 'rgba(246,185,0,0.55)' },
  stepLabel: { fontFamily: fonts.medium, fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  stepLabelDone: { fontFamily: fonts.semibold, color: colors.white },
  stepHint: { fontFamily: fonts.regular, fontSize: 8.5, color: 'rgba(255,255,255,0.3)', marginTop: 2 },
  footer: { marginTop: 'auto' },
  referenceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 12, marginBottom: 14 },
  referenceLabel: { fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1.2, color: 'rgba(255,255,255,0.35)' },
  referenceValue: { fontFamily: 'monospace', fontSize: 9, color: 'rgba(255,255,255,0.65)' },
  waiting: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, justifyContent: 'center' },
  waitingText: { flex: 1, fontFamily: fonts.regular, fontSize: 8.5, lineHeight: 13, color: 'rgba(255,255,255,0.4)', textAlign: 'center' },
});
