import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { MessageCard } from '@/components/Cards';
import { Screen } from '@/components/Screen';
import { Button, EmptyState } from '@/components/ui';
import { formatGHSShort } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, layout, radii } from '@/theme';
import type { MessageStatus } from '@/types';

type FilterKey = 'all' | 'drafts' | 'sending' | 'delivered' | 'issues';

const FILTERS: { key: FilterKey; label: string; statuses: MessageStatus[] | null }[] = [
  { key: 'all', label: 'All', statuses: null },
  { key: 'drafts', label: 'Drafts', statuses: ['DRAFT', 'AWAITING_PAYMENT'] },
  { key: 'sending', label: 'In transit', statuses: ['PAYMENT_CONFIRMED', 'PROCESSING', 'SENT'] },
  { key: 'delivered', label: 'Delivered', statuses: ['DELIVERED'] },
  { key: 'issues', label: 'Needs attention', statuses: ['FAILED', 'REFUNDED'] },
];

export default function Messages() {
  const { data } = useApp();
  const [filter, setFilter] = useState<FilterKey>('all');

  const sorted = useMemo(() => [...data.messages].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.messages]);
  const active = FILTERS.find((item) => item.key === filter) ?? FILTERS[0];
  const visible = sorted.filter((message) => !active.statuses || active.statuses.includes(message.status));

  const gifted = sorted.reduce((sum, message) => (message.status === 'DRAFT' || message.status === 'AWAITING_PAYMENT' ? sum : sum + message.giftAmountPesewas), 0);
  const needsPayment = sorted.filter((message) => message.status === 'AWAITING_PAYMENT').length;

  const countFor = (key: FilterKey) => {
    const item = FILTERS.find((entry) => entry.key === key);
    if (!item?.statuses) return sorted.length;
    return sorted.filter((message) => item.statuses?.includes(message.status)).length;
  };

  return (
    <Screen tab>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>Your words</Text>
          <Text style={styles.title}>Messages</Text>
          <Text style={styles.sub}>Every message, payment and delivery in one place.</Text>
        </View>
      </View>

      <View style={styles.summary}>
        <View style={{ flex: 1 }}>
          <Text style={styles.summaryLabel}>GIFTS SENT</Text>
          <Text style={styles.summaryValue}>{formatGHSShort(gifted)}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={{ flex: 1 }}>
          <Text style={styles.summaryLabel}>MESSAGES</Text>
          <Text style={styles.summaryValue}>{sorted.length}</Text>
        </View>
        {needsPayment > 0 ? (
          <>
            <View style={styles.summaryDivider} />
            <Pressable style={{ flex: 1 }} onPress={() => setFilter('drafts')} accessibilityRole="button">
              <Text style={styles.summaryLabel}>TO PAY</Text>
              <Text style={[styles.summaryValue, { color: colors.warning }]}>{needsPayment}</Text>
            </Pressable>
          </>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsBleed} contentContainerStyle={styles.chips}>
        {FILTERS.map((item) => {
          const selected = filter === item.key;
          const count = countFor(item.key);
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={[styles.chip, selected && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.chipText, selected && styles.chipTextActive]}>{item.label}</Text>
              <View style={[styles.chipCount, selected && styles.chipCountActive]}>
                <Text style={[styles.chipCountText, selected && styles.chipCountTextActive]}>{count}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {visible.length > 0 ? (
        <View style={{ gap: 10 }}>
          {visible.map((message) => (
            <MessageCard key={message.id} message={message} onPress={() => router.push(`/message/${message.id}`)} />
          ))}
        </View>
      ) : (
        <EmptyState
          icon={filter === 'issues' ? 'checkmark-done-outline' : 'mail-outline'}
          title={filter === 'issues' ? 'Nothing needs attention' : 'No messages here yet'}
          body={filter === 'issues' ? 'When a payment or delivery needs a second look, it will appear here.' : 'Your next thoughtful message starts with a template and a few heartfelt words.'}
          actionLabel="Find a template"
          onAction={() => router.push('/templates')}
        />
      )}

      <Button title="Write a new message" icon="create-outline" variant="outline" onPress={() => router.push('/templates?mode=send')} style={{ marginTop: 22 }} />

      <View style={styles.footerRow}>
        <Ionicons name="information-circle-outline" size={12} color={colors.mutedLight} />
        <Text style={styles.footerText}>Messages are marked delivered only after confirmation from the delivery network.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 4, marginBottom: 16 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep },
  title: { fontFamily: fonts.display, fontSize: 34, letterSpacing: -0.8, color: colors.ink, marginTop: 3 },
  sub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 4 },
  summary: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.purpleDeep, borderRadius: radii.lg, paddingVertical: 13, paddingHorizontal: 16, gap: 14 },
  summaryLabel: { fontFamily: fonts.semibold, fontSize: 7, letterSpacing: 1.3, color: 'rgba(255,255,255,0.42)' },
  summaryValue: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.white, letterSpacing: -0.3, marginTop: 2 },
  summaryDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.12)' },
  chipsBleed: { marginHorizontal: -layout.screenPadding, marginTop: 16, marginBottom: 16 },
  chips: { paddingHorizontal: layout.screenPadding, gap: 7 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: radii.pill, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chipActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  chipText: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.muted },
  chipTextActive: { color: colors.white },
  chipCount: { minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  chipCountActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  chipCountText: { fontFamily: fonts.bold, fontSize: 8.5, color: colors.muted },
  chipCountTextActive: { color: colors.gold },
  footerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, justifyContent: 'center', marginTop: 18 },
  footerText: { flex: 1, fontFamily: fonts.regular, fontSize: 9, lineHeight: 13, color: colors.mutedLight, textAlign: 'center' },
});
