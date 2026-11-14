import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { LogoMark } from '@/components/Logo';
import { IconButton, Screen } from '@/components/Screen';
import { Avatar, Badge, Button, InfoBanner, Surface } from '@/components/ui';
import { DELIVERY_STATUS_META, MESSAGE_STATUS_META, NETWORKS, collectionBySlug } from '@/lib/constants';
import { showConfirm } from '@/lib/dialogs';
import { errorMessage, formatDateTime, formatGHS, formatPhone, formatTime, maskPhone } from '@/lib/format';
import { openHostedCheckout } from '@/services/paymentFlow';
import { useApp } from '@/store/AppProvider';
import { collectionGradients, colors, fonts, radii } from '@/theme';
import type { DeliveryEvent, DeliveryStatus } from '@/types';

const EVENT_ICONS: Record<DeliveryStatus, React.ComponentProps<typeof Ionicons>['name']> = {
  PENDING: 'time-outline',
  PAYMENT_CONFIRMED: 'card-outline',
  PROCESSING: 'sync-outline',
  SENT: 'paper-plane-outline',
  DELIVERED: 'checkmark-done-outline',
  FAILED: 'alert-circle-outline',
};

const NEXT_STEP: Partial<Record<DeliveryStatus, { to: 'PROCESSING' | 'SENT' | 'DELIVERED'; label: string; note: string }>> = {
  PAYMENT_CONFIRMED: { to: 'PROCESSING', label: 'Simulate processing', note: 'Message page prepared and SMS notification queued (simulated).' },
  PROCESSING: { to: 'SENT', label: 'Simulate sending', note: 'SMS notification accepted by the delivery provider (simulated).' },
  SENT: { to: 'DELIVERED', label: 'Simulate delivery confirmation', note: 'Simulated delivery receipt received from the SMS provider.' },
};

export default function MessageDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isDemo, startDraftFromMessage, advanceSimulatedDelivery, retryDelivery, resumePayment, refreshMessage, refreshPayment, deleteDraftMessage } = useApp();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const message = data.messages.find((item) => item.id === id);
  const transaction = data.transactions.find((item) => item.messageId === id);
  const network = NETWORKS.find((item) => item.code === message?.recipient.network);

  useEffect(() => {
    if (isDemo || !id) return;
    void refreshMessage(id).catch(() => undefined);
    const timer = setInterval(() => {
      void refreshMessage(id).catch(() => undefined);
    }, 5000);
    return () => clearInterval(timer);
  }, [id, isDemo, refreshMessage]);

  if (!message) {
    return (
      <Screen>
        <Text style={styles.missingTitle}>Message not found</Text>
        <Text style={styles.missingBody}>It may have been deleted from this device.</Text>
        <Button title="Back to messages" onPress={() => router.replace('/(tabs)/messages')} style={{ marginTop: 18 }} />
      </Screen>
    );
  }

  const collection = collectionBySlug(message.collectionSlug);
  const status = MESSAGE_STATUS_META[message.status];
  const events = [...message.events].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const next = isDemo
    ? NEXT_STEP[message.deliveryStatus]
    : message.isSimulated && message.deliveryStatus === 'SENT'
      ? NEXT_STEP.SENT
      : undefined;
  const paymentFailed = transaction?.status === 'FAILED';

  const shareRef = () => {
    void Share.share({
      message: `UbuntuPay delivery ${message.deliveryReference ?? ''}\nTo: ${message.recipient.fullName}\nStatus: ${status.label}\nGift: ${formatGHS(message.giftAmountPesewas)}\n${message.isSimulated ? 'Simulated delivery.' : ''}`,
    });
  };

  const finishPayment = async () => {
    setBusy(true);
    setActionError(null);
    try {
      const bundle = await resumePayment(message.id);
      if (bundle.payment.simulated) {
        router.push(`/checkout-simulation?ref=${bundle.transaction.reference}`);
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
      router.push(`/processing?ref=${bundle.transaction.reference}`);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const advance = async () => {
    if (!next) return;
    setBusy(true);
    try {
      await advanceSimulatedDelivery(message.id, next.to, next.note);
    } finally {
      setBusy(false);
    }
  };

  const retry = async () => {
    setBusy(true);
    try {
      await retryDelivery(message.id);
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    showConfirm({
      title: 'Delete this message?',
      message: isDemo
        ? 'This removes the message from your history on this device. Delivery references cannot be restored.'
        : 'This removes the message and its delivery timeline from your account. Delivery references cannot be restored.',
      confirmLabel: 'Delete',
      cancelLabel: 'Keep it',
      destructive: true,
      onConfirm: async () => {
        await deleteDraftMessage(message.id);
        router.replace('/(tabs)/messages');
      },
    });
  };

  const sendAgain = () => {
    startDraftFromMessage(message);
    router.push('/compose/message');
  };

  return (
    <Screen>
      <View style={styles.topRow}>
        <IconButton icon="arrow-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/messages'))} accessibilityLabel="Go back" />
        <Text style={styles.topTitle}>Delivery tracking</Text>
        <IconButton icon="help-circle-outline" onPress={() => router.push('/support')} accessibilityLabel="Get support" />
      </View>

      <LinearGradient colors={collectionGradients[collection.slug]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" style={styles.heroGlow} />
        <View pointerEvents="none" style={styles.heroRing} />
        <View style={styles.heroTop}>
          <View style={styles.heroTag}>
            <Text style={styles.heroTagText}>{collection.name} collection</Text>
          </View>
          <Badge label={status.label} tone={status.tone} />
        </View>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Text style={styles.heroKicker}>A MESSAGE FOR</Text>
          <Text style={styles.heroName}>{message.recipient.fullName}</Text>
          <Text style={styles.heroSubject} numberOfLines={2}>{message.subject}</Text>
          <View style={styles.heroBottom}>
            <View style={styles.giftSeal}>
              <Text style={styles.giftLabel}>GIFT</Text>
              <Text style={styles.giftAmount}>{formatGHS(message.giftAmountPesewas, { decimals: false })}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroMetaLabel}>DELIVERY REFERENCE</Text>
              <Text style={styles.heroRef}>{message.deliveryReference ?? 'Created after payment'}</Text>
            </View>
            <Pressable onPress={shareRef} style={styles.heroShare} accessibilityLabel="Share delivery reference">
              <Ionicons name="share-social-outline" size={15} color={colors.ink} />
            </Pressable>
          </View>
        </View>
      </LinearGradient>

      {message.isSimulated ? (
        <View style={styles.simStrip}>
          <Ionicons name="flask-outline" size={12} color={colors.warning} />
          <Text style={styles.simStripText}>Simulated delivery — no real SMS was sent.</Text>
        </View>
      ) : null}

      {paymentFailed ? (
        <View style={styles.actionPanel}>
          <Text style={styles.panelTitle}>Payment was not completed</Text>
          <Text style={styles.panelBody}>No fee was charged and no message was released. Every attempt keeps its own reference.</Text>
          {actionError ? (
            <InfoBanner tone="danger" icon="alert-circle" title="Payment could not start" body={actionError} style={{ marginTop: 10 }} />
          ) : null}
          <Button
            title={transaction?.isSimulated ? 'Try the simulated payment again' : 'Try payment again'}
            icon="refresh"
            onPress={finishPayment}
            loading={busy}
            disabled={busy}
            style={{ marginTop: 12 }}
          />
          <Pressable onPress={remove} style={styles.textDanger} accessibilityRole="button">
            <Text style={styles.textDangerText}>Delete this message</Text>
          </Pressable>
        </View>
      ) : null}

      {message.status === 'FAILED' && !paymentFailed ? (
        <InfoBanner tone="danger" icon="alert-circle" title="Delivery needs attention" body={message.failureReason ?? 'The provider could not deliver this message.'} style={{ marginTop: 12 }} />
      ) : null}

      {message.status === 'AWAITING_PAYMENT' && transaction ? (
        <View style={styles.actionPanel}>
          <Text style={styles.panelTitle}>Finish this message</Text>
          <Text style={styles.panelBody}>
            The message is saved but not yet released. Complete the {transaction.isSimulated ? 'simulated ' : ''}mobile money payment to begin delivery.
          </Text>
          {actionError ? (
            <InfoBanner tone="danger" icon="alert-circle" title="Payment could not start" body={actionError} style={{ marginTop: 10 }} />
          ) : null}
          <Button
            title={transaction.isSimulated ? 'Complete simulated payment' : 'Pay with mobile money'}
            icon="card-outline"
            onPress={finishPayment}
            loading={busy}
            disabled={busy}
            style={{ marginTop: 12 }}
          />
          <Pressable onPress={remove} style={styles.textDanger} accessibilityRole="button">
            <Text style={styles.textDangerText}>Delete this message</Text>
          </Pressable>
        </View>
      ) : null}

      {message.status === 'DRAFT' ? (
        <View style={styles.actionPanel}>
          <Text style={styles.panelTitle}>Still a draft</Text>
          <Text style={styles.panelBody}>Your words are saved. Finish the message and choose a gift to send it.</Text>
          <Button title="Continue editing" icon="create-outline" onPress={sendAgain} style={{ marginTop: 12 }} />
          <Pressable
            onPress={() => {
              startDraftFromMessage(message);
              router.push('/compose/preview');
            }}
            style={styles.textLink}
            accessibilityRole="button"
          >
            <Text style={styles.textLinkText}>Review as it stands</Text>
          </Pressable>
        </View>
      ) : null}

      {next && !paymentFailed ? (
        <Surface style={styles.simPanel} padded={false}>
          <View style={styles.simHead}>
            <View style={styles.simIcon}>
              <Ionicons name="flask" size={15} color={colors.purple} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.simTitle}>Simulation control</Text>
              <Text style={styles.simBody}>
                {isDemo
                  ? 'This demo lets you move the delivery forward. Every step writes a clearly labelled simulated event.'
                  : 'Record the simulated delivery receipt to finish tracking. The event is written server-side and labelled simulated.'}
              </Text>
            </View>
          </View>
          <Button title={next.label} icon="play" size="md" onPress={advance} loading={busy} disabled={busy} />
          <Text style={styles.simFoot}>Production delivery advances only through verified provider callbacks.</Text>
        </Surface>
      ) : null}

      {message.status === 'FAILED' && !paymentFailed ? (
        <Button title="Retry delivery" icon="refresh" onPress={retry} loading={busy} disabled={busy} style={{ marginTop: 12 }} />
      ) : null}

      <Surface style={styles.timelineCard} padded={false}>
        <Text style={styles.cardLabel}>DELIVERY TIMELINE</Text>
        {events.map((event, index) => (
          <TimelineRow key={event.id} event={event} last={index === events.length - 1} />
        ))}
        {message.status !== 'DELIVERED' && !paymentFailed ? (
          <View style={styles.awaiting}>
            <Ionicons name="time-outline" size={14} color={colors.mutedLight} />
            <Text style={styles.awaitingText}>
              {message.status === 'FAILED' ? 'Delivery stopped. Retry or contact support.' : 'Awaiting the next verified provider confirmation.'}
            </Text>
          </View>
        ) : null}
      </Surface>

      <Surface style={styles.contentCard} padded={false}>
        <View style={styles.contentHead}>
          <Text style={styles.cardLabel}>THE MESSAGE</Text>
          <Badge label={message.isSimulated ? 'Simulated' : 'Live'} tone={message.isSimulated ? 'neutral' : 'blue'} />
        </View>
        <Text style={styles.subject}>{message.subject}</Text>
        <Text style={styles.body}>{message.body}</Text>
        {message.media.map((item) =>
          item.type === 'image' ? (
            <Image key={item.id} source={{ uri: item.uri }} style={styles.media} contentFit="cover" />
          ) : (
            <View key={item.id} style={styles.videoRow}>
              <View style={styles.videoIcon}>
                <Ionicons name="play" size={11} color={colors.white} />
              </View>
              <Text style={styles.videoText}>Video greeting attached</Text>
            </View>
          ),
        )}
        <View style={styles.signatureRow}>
          <LogoMark size={22} />
          <Text style={styles.signatureText}>Sent with UbuntuPay · {formatGHS(message.giftAmountPesewas)} gift</Text>
        </View>
      </Surface>

      <Surface style={styles.infoCard} padded={false}>
        <Text style={styles.cardLabel}>RECIPIENT</Text>
        <View style={styles.recipientRow}>
          <Avatar name={message.recipient.fullName} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.recipientName}>{message.recipient.fullName}</Text>
            <Text style={styles.recipientMeta}>{formatPhone(message.recipient.phone)} · {network?.name}</Text>
          </View>
          <Badge label="SMS notified" tone="blue" icon="chatbubble-outline" />
        </View>
        <Text style={styles.maskNote}>For privacy, the delivery SMS shows {maskPhone(message.recipient.phone)} and a private link.</Text>
      </Surface>

      {transaction ? (
        <Surface style={styles.paymentCard} padded={false}>
          <View style={styles.contentHead}>
            <Text style={styles.cardLabel}>PAYMENT</Text>
            <Badge label={transaction.status === 'SUCCESS' ? 'Paid' : transaction.status === 'FAILED' ? 'Failed' : 'Pending'} tone={transaction.status === 'SUCCESS' ? 'green' : transaction.status === 'FAILED' ? 'red' : 'gold'} />
          </View>
          <PayRow label="Payment reference" value={transaction.reference} mono />
          <PayRow label="Gift" value={formatGHS(transaction.giftAmountPesewas)} />
          <PayRow label="Commission (10%)" value={formatGHS(transaction.commissionPesewas)} />
          <PayRow label="Processing (1.95%)" value={formatGHS(transaction.processingFeePesewas)} />
          <PayRow label="Total charged" value={formatGHS(transaction.grossAmountPesewas)} strong />
          <PayRow label="Created" value={formatDateTime(transaction.createdAt)} />
          {transaction.isSimulated ? <Text style={styles.simNote}>Simulated payment · not a real Paystack transaction.</Text> : null}
          <Pressable onPress={() => router.push(`/transaction/${transaction.id}`)} style={styles.viewTx} accessibilityRole="button">
            <Text style={styles.viewTxText}>View transaction details</Text>
            <Ionicons name="arrow-forward" size={13} color={colors.purple} />
          </Pressable>
        </Surface>
      ) : null}

      <View style={styles.actions}>
        <Button title="Send a similar message" icon="copy-outline" variant="outline" onPress={sendAgain} />
        <Button title="Contact support" variant="ghost" icon="headset-outline" onPress={() => router.push('/support')} />
      </View>

      {message.status === 'DELIVERED' ? (
        <View style={styles.finalNote}>
          <Ionicons name="heart" size={12} color={colors.goldDeep} />
          <Text style={styles.finalText}>Delivered with care · {message.deliveredAt ? formatDateTime(message.deliveredAt) : formatTime(message.sentAt)}</Text>
        </View>
      ) : null}
    </Screen>
  );
}

function TimelineRow({ event, last }: { event: DeliveryEvent; last: boolean }) {
  const meta = DELIVERY_STATUS_META[event.status];
  const failed = event.status === 'FAILED';
  const done = event.status === 'DELIVERED' || event.status === 'SENT';
  return (
    <View style={styles.tlRow}>
      <View style={styles.tlRail}>
        <View style={[styles.tlDot, failed && { backgroundColor: colors.dangerTint, borderColor: colors.danger }, done && styles.tlDotDone]}>
          <Ionicons name={EVENT_ICONS[event.status]} size={12} color={failed ? colors.danger : done ? colors.ink : colors.purple} />
        </View>
        {!last ? <View style={[styles.tlLine, done && { backgroundColor: colors.gold }]} /> : null}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 2 : 15 }}>
        <View style={styles.tlTop}>
          <Text style={[styles.tlLabel, failed && { color: colors.danger }]}>{meta.label}</Text>
          <Text style={styles.tlTime}>{formatTime(event.createdAt)}</Text>
        </View>
        <Text style={styles.tlNote}>{event.note}</Text>
        <View style={styles.tlSource}>
          <Ionicons name={event.source === 'simulation' ? 'flask-outline' : 'server-outline'} size={9} color={colors.mutedLight} />
          <Text style={styles.tlSourceText}>{event.source === 'simulation' ? 'Simulated event' : event.source === 'paystack' ? 'Paystack callback' : event.source === 'sms' ? 'SMS provider' : 'UbuntuPay system'}</Text>
        </View>
      </View>
    </View>
  );
}

function PayRow({ label, value, mono, strong }: { label: string; value: string; mono?: boolean; strong?: boolean }) {
  return (
    <View style={styles.payRow}>
      <Text style={styles.payLabel}>{label}</Text>
      <Text style={[styles.payValue, mono && styles.payMono, strong && styles.payStrong]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  topTitle: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.muted, letterSpacing: 0.4 },
  hero: { height: 268, borderRadius: radii.xxl, padding: 18, overflow: 'hidden' },
  heroGlow: { position: 'absolute', right: -60, top: -80, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.1)' },
  heroRing: { position: 'absolute', right: -30, bottom: -100, width: 220, height: 220, borderRadius: 110, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroTag: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radii.pill, paddingHorizontal: 8, paddingVertical: 4 },
  heroTagText: { fontFamily: fonts.semibold, fontSize: 7.5, letterSpacing: 1.1, textTransform: 'uppercase', color: 'rgba(255,255,255,0.9)' },
  heroKicker: { fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1.4, color: 'rgba(255,255,255,0.55)' },
  heroName: { fontFamily: fonts.display, fontSize: 30, letterSpacing: -0.6, color: colors.white, marginTop: 2 },
  heroSubject: { fontFamily: fonts.regular, fontSize: 11, color: 'rgba(255,255,255,0.65)', marginTop: 3 },
  heroBottom: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)' },
  giftSeal: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  giftLabel: { fontFamily: fonts.bold, fontSize: 5.8, letterSpacing: 0.9, color: 'rgba(23,13,39,0.6)' },
  giftAmount: { fontFamily: fonts.extrabold, fontSize: 10, color: colors.ink },
  heroMetaLabel: { fontFamily: fonts.bold, fontSize: 6.2, letterSpacing: 1.1, color: 'rgba(255,255,255,0.45)' },
  heroRef: { fontFamily: 'monospace', fontSize: 9.5, color: colors.white, marginTop: 3 },
  heroShare: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.88)', alignItems: 'center', justifyContent: 'center' },
  simStrip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.goldTint, borderRadius: radii.sm, paddingHorizontal: 10, paddingVertical: 7, marginTop: 10 },
  simStripText: { fontFamily: fonts.medium, fontSize: 9, color: colors.warning },
  actionPanel: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.line, padding: 15, marginTop: 12 },
  panelTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  panelBody: { fontFamily: fonts.regular, fontSize: 10.5, lineHeight: 16, color: colors.muted, marginTop: 3 },
  textDanger: { alignItems: 'center', paddingTop: 12 },
  textDangerText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.danger },
  textLink: { alignItems: 'center', paddingTop: 11 },
  textLinkText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.purple },
  simPanel: { borderRadius: radii.xl, padding: 14, marginTop: 12 },
  simHead: { flexDirection: 'row', gap: 9, marginBottom: 11 },
  simIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  simTitle: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  simBody: { fontFamily: fonts.regular, fontSize: 9.5, lineHeight: 14, color: colors.muted, marginTop: 2 },
  simFoot: { fontFamily: fonts.regular, fontSize: 8, color: colors.mutedLight, marginTop: 7, textAlign: 'center' },
  timelineCard: { borderRadius: radii.xl, padding: 15, marginTop: 12 },
  cardLabel: { fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.3, color: colors.mutedLight, marginBottom: 11 },
  tlRow: { flexDirection: 'row', gap: 10 },
  tlRail: { alignItems: 'center', width: 22 },
  tlDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  tlDotDone: { backgroundColor: colors.gold, borderColor: colors.gold },
  tlLine: { width: 1.5, flex: 1, minHeight: 22, backgroundColor: colors.line, marginVertical: 2 },
  tlTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tlLabel: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
  tlTime: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight },
  tlNote: { fontFamily: fonts.regular, fontSize: 9.5, lineHeight: 14, color: colors.muted, marginTop: 2 },
  tlSource: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  tlSourceText: { fontFamily: fonts.medium, fontSize: 7.5, color: colors.mutedLight },
  awaiting: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line },
  awaitingText: { flex: 1, fontFamily: fonts.regular, fontSize: 9, color: colors.mutedLight },
  contentCard: { borderRadius: radii.xl, padding: 15, marginTop: 12 },
  contentHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  subject: { fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.4, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 20, color: colors.inkSoft, marginTop: 7 },
  media: { width: '100%', height: 170, borderRadius: radii.md, marginTop: 11 },
  videoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.purpleTint, borderRadius: radii.md, padding: 10, marginTop: 10 },
  videoIcon: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  videoText: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.purple },
  signatureRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 14, paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.line },
  signatureText: { fontFamily: fonts.medium, fontSize: 8.5, color: colors.muted },
  infoCard: { borderRadius: radii.xl, padding: 14, marginTop: 12 },
  recipientRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recipientName: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  recipientMeta: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.muted, marginTop: 2 },
  maskNote: { fontFamily: fonts.regular, fontSize: 8.5, lineHeight: 13, color: colors.mutedLight, marginTop: 9 },
  paymentCard: { borderRadius: radii.xl, padding: 14, marginTop: 12 },
  payRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 3.5, gap: 10 },
  payLabel: { fontFamily: fonts.regular, fontSize: 10, color: colors.muted },
  payValue: { fontFamily: fonts.medium, fontSize: 10, color: colors.inkSoft, maxWidth: '60%', textAlign: 'right' },
  payMono: { fontFamily: 'monospace', fontSize: 8.5 },
  payStrong: { fontFamily: fonts.extrabold, fontSize: 13, color: colors.ink },
  simNote: { fontFamily: fonts.regular, fontSize: 8, color: colors.warning, marginTop: 7 },
  viewTx: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line },
  viewTxText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.purple },
  actions: { marginTop: 14, gap: 2 },
  finalNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 12 },
  finalText: { fontFamily: fonts.medium, fontSize: 9, color: colors.goldDeep },
  missingTitle: { fontFamily: fonts.display, fontSize: 28, color: colors.ink },
  missingBody: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 8 },
});
