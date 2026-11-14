import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Input } from '@/components/Input';
import { PageHeader, Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Badge, Button, EmptyState, Surface } from '@/components/ui';
import { showInfo } from '@/lib/dialogs';
import { timeAgo } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';
import type { SupportTicket, TicketStatus } from '@/types';

const CATEGORIES = ['Payment issue', 'Delivery issue', 'Refund request', 'Account & access', 'Something else'];

const STATUS_META: Record<TicketStatus, { label: string; tone: 'gold' | 'blue' | 'green' | 'neutral' }> = {
  OPEN: { label: 'Open', tone: 'gold' },
  PENDING: { label: 'In progress', tone: 'blue' },
  RESOLVED: { label: 'Resolved', tone: 'green' },
  CLOSED: { label: 'Closed', tone: 'neutral' },
};

export default function Support() {
  const { data, createTicket } = useApp();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const startTicket = (topic?: string) => {
    setSubject('');
    setBody('');
    setError('');
    setCategory(topic ?? CATEGORIES[0]);
    setOpen(true);
  };

  const submit = async () => {
    if (subject.trim().length < 4) {
      setError('Please give your request a short subject.');
      return;
    }
    if (body.trim().length < 10) {
      setError('Add a little more detail so we can help quickly.');
      return;
    }
    setSubmitting(true);
    try {
      const ticket = await createTicket(subject.trim(), category, body.trim());
      setOpen(false);
      setSubject('');
      setBody('');
      setTimeout(() => router.push(`/support/${ticket.id}`), 120);
    } finally {
      setSubmitting(false);
    }
  };

  const tickets = [...data.tickets].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  return (
    <Screen>
      <PageHeader title="Customer support" subtitle="We reply 7 days a week, usually within a few hours." />

      <Surface style={styles.hero} padded={false}>
        <View style={styles.heroGlow} />
        <View style={styles.heroIcon}>
          <Ionicons name="headset" size={24} color={colors.gold} />
        </View>
        <Text style={styles.heroEyebrow}>HERE TO HELP</Text>
        <Text style={styles.heroTitle}>Tell us what happened.</Text>
        <Text style={styles.heroBody}>
          Payment, delivery or refund questions are handled by a real person. Include your UBP reference when you can.
        </Text>
        <View style={styles.heroActions}>
          <Button title="Start a conversation" icon="chatbubble-ellipses" onPress={() => startTicket()} />
        </View>
        <Pressable
          onPress={() => {
            void Linking.openURL('mailto:support@ubuntupay.com?subject=UbuntuPay%20support').catch(() =>
              showInfo('Email support', 'Write to support@ubuntupay.com and we will reply within one business day.'),
            );
          }}
          style={styles.heroLink}
          accessibilityRole="button"
        >
          <Ionicons name="mail-outline" size={13} color="rgba(255,255,255,0.75)" />
          <Text style={styles.heroLinkText}>support@ubuntupay.com</Text>
        </Pressable>
      </Surface>

      <Text style={styles.sectionLabel}>WHAT CAN WE HELP WITH?</Text>
      <View style={styles.chips}>
        {CATEGORIES.map((topic) => (
          <Pressable key={topic} onPress={() => startTicket(topic)} style={({ pressed }) => [styles.chip, pressed && { backgroundColor: colors.purpleTint }]} accessibilityRole="button">
            <Text style={styles.chipText}>{topic}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionLabel}>YOUR CONVERSATIONS</Text>
      {tickets.length === 0 ? (
        <Surface style={{ borderRadius: radii.xl }}>
          <EmptyState icon="chatbubbles-outline" title="No conversations yet" body="Start a conversation and we will keep every reply in one place." actionLabel="Start a conversation" onAction={() => startTicket()} />
        </Surface>
      ) : (
        <View style={{ gap: 9 }}>
          {tickets.map((ticket) => (
            <TicketRow key={ticket.id} ticket={ticket} />
          ))}
        </View>
      )}

      <Text style={styles.sectionLabel}>COMMON ANSWERS</Text>
      <Surface style={styles.faqGroup} padded={false}>
        <Faq
          icon="card-outline"
          title="I paid but my message is still pending"
          body="A message is only released after the server verifies your payment with Paystack. If the network is slow, this can take a few minutes. Open the message to see its live status, and contact us with the UBP-PAY reference if it stays pending for more than 15 minutes."
        />
        <Faq
          icon="time-outline"
          title="When does a message count as delivered?"
          body="Only when a delivery confirmation is recorded. UbuntuPay will never show Delivered based on a tap or a timer. You can follow each step — Payment confirmed, Processing, Sent, Delivered — from the message tracking screen."
        />
        <Faq
          icon="return-down-back-outline"
          title="How do refunds work?"
          body="Refunds are reviewed by the payments team and returned to the sending Mobile Money wallet. Processing fees may not be refundable. Raise a Refund request from the transaction details or from this page with your reference."
          last
        />
      </Surface>

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="New conversation"
        subtitle="A support agent will pick this up from here."
        footer={
          <Button title={submitting ? 'Sending…' : 'Send to support'} onPress={submit} loading={submitting} disabled={submitting} fullWidth />
        }
      >
        <Text style={styles.fieldLabel}>Category</Text>
        <View style={[styles.chips, { marginBottom: 4 }]}>
          {CATEGORIES.map((topic) => {
            const active = category === topic;
            return (
              <Pressable
                key={topic}
                onPress={() => setCategory(topic)}
                style={[styles.chip, active && { backgroundColor: colors.purple, borderColor: colors.purple }]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && { color: colors.white }]}>{topic}</Text>
              </Pressable>
            );
          })}
        </View>
        <Input label="Subject" value={subject} onChangeText={(text) => { setSubject(text); setError(''); }} placeholder="e.g. Payment reference not showing" maxLength={90} required />
        <Input
          label="What happened?"
          value={body}
          onChangeText={(text) => { setBody(text); setError(''); }}
          placeholder="Share the message reference, what you expected, and what you saw."
          multiline
          maxLength={1000}
          showCount
          required
          containerStyle={{ marginTop: 12 }}
        />
        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : (
          <Text style={styles.helper}>Never share your Mobile Money PIN or Paystack secret keys.</Text>
        )}
      </Sheet>
    </Screen>
  );
}

function TicketRow({ ticket }: { ticket: SupportTicket }) {
  const meta = STATUS_META[ticket.status];
  const last = ticket.replies[ticket.replies.length - 1];
  return (
    <Surface style={styles.ticket} padded={false}>
      <Pressable onPress={() => router.push(`/support/${ticket.id}`)} style={({ pressed }) => [styles.ticketInner, pressed && { backgroundColor: colors.canvas }]} accessibilityRole="button">
        <View style={styles.ticketIcon}>
          <Ionicons name={ticket.status === 'RESOLVED' ? 'checkmark-done-outline' : 'chatbubble-outline'} size={17} color={colors.purple} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.ticketTitleRow}>
            <Text style={styles.ticketSubject} numberOfLines={1}>
              {ticket.subject}
            </Text>
            <Badge label={meta.label} tone={meta.tone} />
          </View>
          <Text style={styles.ticketMeta}>
            {ticket.reference} · {ticket.category} · {timeAgo(ticket.updatedAt)}
          </Text>
          {last ? (
            <Text style={styles.ticketSnippet} numberOfLines={1}>
              {last.author === 'support' ? 'Support: ' : 'You: '}
              {last.body}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={15} color={colors.mutedLight} />
      </Pressable>
    </Surface>
  );
}

function Faq({ icon, title, body, last }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; body: string; last?: boolean }) {
  return (
    <Pressable onPress={() => showInfo(title, body)} style={({ pressed }) => [styles.faqRow, last && { borderBottomWidth: 0 }, pressed && { backgroundColor: colors.canvas }]} accessibilityRole="button">
      <View style={styles.faqIcon}>
        <Ionicons name={icon} size={15} color={colors.purple} />
      </View>
      <Text style={styles.faqTitle}>{title}</Text>
      <Ionicons name="add" size={16} color={colors.mutedLight} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radii.xxl, backgroundColor: colors.purpleDeep, padding: 20, overflow: 'hidden' },
  heroGlow: { position: 'absolute', right: -60, top: -70, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(246,185,0,0.14)' },
  heroIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  heroEyebrow: { fontFamily: fonts.bold, fontSize: 8.5, letterSpacing: 1.6, color: 'rgba(246,185,0,0.9)', marginTop: 14 },
  heroTitle: { fontFamily: fonts.display, fontSize: 26, letterSpacing: -0.5, color: colors.white, marginTop: 4 },
  heroBody: { fontFamily: fonts.regular, fontSize: 10.5, lineHeight: 16, color: 'rgba(255,255,255,0.68)', marginTop: 7, maxWidth: 330 },
  heroActions: { marginTop: 15 },
  heroLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 11 },
  heroLinkText: { fontFamily: fonts.semibold, fontSize: 9.5, color: 'rgba(255,255,255,0.75)' },
  sectionLabel: { fontFamily: fonts.bold, fontSize: 8.5, letterSpacing: 1.5, color: colors.mutedLight, marginTop: 20, marginBottom: 8, marginLeft: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 11, paddingVertical: 7 },
  chipText: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.inkSoft },
  ticket: { borderRadius: radii.xl, overflow: 'hidden' },
  ticketInner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  ticketIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  ticketTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ticketSubject: { flex: 1, fontFamily: fonts.bold, fontSize: 11.5, color: colors.ink },
  ticketMeta: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight, marginTop: 2 },
  ticketSnippet: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted, marginTop: 3 },
  faqGroup: { borderRadius: radii.xl, overflow: 'hidden' },
  faqRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  faqIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  faqTitle: { flex: 1, fontFamily: fonts.semibold, fontSize: 10.5, color: colors.inkSoft },
  fieldLabel: { fontFamily: fonts.bold, fontSize: 8.5, letterSpacing: 1.4, color: colors.muted, textTransform: 'uppercase', marginBottom: 7 },
  helper: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight, marginTop: 9 },
  errorText: { fontFamily: fonts.medium, fontSize: 9, color: colors.danger, marginTop: 9 },
});
