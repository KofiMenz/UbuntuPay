import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PageHeader, Screen } from '@/components/Screen';
import { Avatar, Badge, Button, EmptyState, InfoBanner, Surface } from '@/components/ui';
import { formatDateTime, timeAgo } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';
import type { TicketStatus } from '@/types';

const STATUS_META: Record<TicketStatus, { label: string; tone: 'gold' | 'blue' | 'green' | 'neutral' }> = {
  OPEN: { label: 'Open', tone: 'gold' },
  PENDING: { label: 'In progress', tone: 'blue' },
  RESOLVED: { label: 'Resolved', tone: 'green' },
  CLOSED: { label: 'Closed', tone: 'neutral' },
};

export default function TicketThread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, replyToTicket } = useApp();
  const ticket = data.tickets.find((item) => item.id === id);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  if (!ticket) {
    return (
      <Screen>
        <PageHeader title="Conversation" onBack={() => router.back()} />
        <EmptyState icon="chatbubble-ellipses-outline" title="Conversation not found" body="It may have been closed or removed from this device." actionLabel="Back to support" onAction={() => router.replace('/support')} />
      </Screen>
    );
  }

  const meta = STATUS_META[ticket.status];

  const send = async () => {
    if (message.trim().length === 0) return;
    setSending(true);
    try {
      await replyToTicket(ticket.id, message.trim());
      setMessage('');
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <PageHeader title="Conversation" subtitle={`${ticket.reference} · ${ticket.category}`} onBack={() => router.back()} />

      <Surface style={styles.metaCard} padded={false}>
        <View style={{ flex: 1 }}>
          <Text style={styles.metaSubject}>{ticket.subject}</Text>
          <Text style={styles.metaLine}>Opened {formatDateTime(ticket.createdAt)} · Updated {timeAgo(ticket.updatedAt)}</Text>
        </View>
        <Badge label={meta.label} tone={meta.tone} />
      </Surface>

      {ticket.status === 'RESOLVED' ? (
        <InfoBanner title="Marked resolved" body="This conversation has been resolved by support. You can still reply if anything is unclear." tone="purple" icon="checkmark-circle-outline" style={{ marginTop: 10 }} />
      ) : null}

      <View style={styles.thread}>
        {ticket.replies.map((reply) => {
          const isSupport = reply.author === 'support';
          return (
            <View key={reply.id} style={[styles.bubbleRow, isSupport ? styles.rowLeft : styles.rowRight]}>
              {isSupport ? <Avatar name={reply.authorName} size={30} /> : null}
              <View style={[styles.bubble, isSupport ? styles.bubbleSupport : styles.bubbleUser]}>
                <View style={styles.bubbleHead}>
                  <Text style={[styles.author, isSupport ? { color: colors.ink } : { color: 'rgba(255,255,255,0.82)' }]}>{reply.authorName}</Text>
                  <Text style={[styles.time, isSupport ? { color: colors.mutedLight } : { color: 'rgba(255,255,255,0.55)' }]}>{timeAgo(reply.createdAt)}</Text>
                </View>
                <Text style={[styles.bubbleText, isSupport ? { color: colors.inkSoft } : { color: colors.white }]}>{reply.body}</Text>
              </View>
            </View>
          );
        })}
      </View>

      <Surface style={styles.composer} padded={false}>
        <Text style={styles.composerLabel}>Reply to support</Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Add an update or answer a question…"
          placeholderTextColor={colors.mutedLight}
          multiline
          maxLength={800}
          style={styles.input}
        />
        <View style={styles.quickRow}>
          {['Any update?', 'Thank you', 'Issue is resolved'].map((text) => (
            <Pressable key={text} onPress={() => setMessage(text)} style={styles.quickChip} accessibilityRole="button">
              <Text style={styles.quickText}>{text}</Text>
            </Pressable>
          ))}
        </View>
        <Button title={sending ? 'Sending…' : 'Send reply'} icon="send" onPress={send} loading={sending} disabled={sending || message.trim().length === 0} fullWidth />
        <View style={styles.secure}>
          <Ionicons name="lock-closed-outline" size={11} color={colors.mutedLight} />
          <Text style={styles.secureText}>Support will never ask for your Mobile Money PIN.</Text>
        </View>
      </Surface>

      <Pressable onPress={() => router.push('/transactions')} style={styles.linkRow} accessibilityRole="button">
        <Ionicons name="reader-outline" size={14} color={colors.purple} />
        <Text style={styles.linkText}>Open transaction history</Text>
        <Ionicons name="arrow-forward" size={13} color={colors.purple} />
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  metaCard: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radii.xl, padding: 13 },
  metaSubject: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  metaLine: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight, marginTop: 3 },
  thread: { marginTop: 16, gap: 12 },
  bubbleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 7 },
  rowLeft: { justifyContent: 'flex-start', paddingRight: 30 },
  rowRight: { justifyContent: 'flex-end', paddingLeft: 42 },
  bubble: { borderRadius: 17, paddingHorizontal: 13, paddingVertical: 10, maxWidth: '100%' },
  bubbleSupport: { backgroundColor: colors.surface, borderTopLeftRadius: 5, borderWidth: 1, borderColor: colors.line, flexShrink: 1 },
  bubbleUser: { backgroundColor: colors.purple, borderTopRightRadius: 5, flexShrink: 1 },
  bubbleHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginBottom: 4 },
  author: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.1 },
  time: { fontFamily: fonts.regular, fontSize: 7.5 },
  bubbleText: { fontFamily: fonts.regular, fontSize: 10.5, lineHeight: 16 },
  composer: { borderRadius: radii.xl, padding: 13, marginTop: 18 },
  composerLabel: { fontFamily: fonts.bold, fontSize: 8.5, letterSpacing: 1.3, color: colors.muted, textTransform: 'uppercase', marginBottom: 7 },
  input: { minHeight: 72, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.canvas, paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.regular, fontSize: 11, lineHeight: 17, color: colors.ink, textAlignVertical: 'top' },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 },
  quickChip: { borderRadius: radii.pill, backgroundColor: colors.purpleTint, paddingHorizontal: 10, paddingVertical: 5 },
  quickText: { fontFamily: fonts.semibold, fontSize: 8.5, color: colors.purple },
  secure: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 9 },
  secureText: { fontFamily: fonts.regular, fontSize: 8, color: colors.mutedLight },
  linkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 18, marginBottom: 6 },
  linkText: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.purple },
});
