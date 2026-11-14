import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { IconButton, Screen } from '@/components/Screen';
import { Badge, EmptyState } from '@/components/ui';
import { NETWORKS, TRANSACTION_STATUS_META } from '@/lib/constants';
import { formatDateShort, formatGHS, formatGHSShort } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, gradients, layout, radii } from '@/theme';
import type { TransactionStatus } from '@/types';

type Filter = 'all' | 'success' | 'pending' | 'failed';

const FILTERS: { key: Filter; label: string; statuses: TransactionStatus[] | null }[] = [
  { key: 'all', label: 'All', statuses: null },
  { key: 'success', label: 'Successful', statuses: ['SUCCESS'] },
  { key: 'pending', label: 'Pending', statuses: ['INITIALIZED', 'PENDING'] },
  { key: 'failed', label: 'Failed / refunded', statuses: ['FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'] },
];

export default function Transactions() {
  const { data, isDemo } = useApp();
  const [filter, setFilter] = useState<Filter>('all');

  const sorted = useMemo(() => [...data.transactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.transactions]);
  const activeFilter = FILTERS.find((item) => item.key === filter) ?? FILTERS[0];
  const visible = sorted.filter((item) => !activeFilter.statuses || activeFilter.statuses.includes(item.status));

  const successful = sorted.filter((item) => item.status === 'SUCCESS');
  const total = successful.reduce((sum, item) => sum + item.grossAmountPesewas, 0);
  const commission = successful.reduce((sum, item) => sum + item.commissionPesewas, 0);

  return (
    <Screen tab={false}>
      <View style={styles.topRow}>
        <IconButton icon="arrow-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'))} accessibilityLabel="Go back" />
        <Text style={styles.topTitle}>Transactions</Text>
        <View style={{ width: 42 }} />
      </View>

      <Text style={styles.eyebrow}>Money trail</Text>
      <Text style={styles.title}>Every payment,{'\n'}clearly recorded.</Text>
      <Text style={styles.sub}>Gifts, fees and payment references for every message you have sent.</Text>

      <LinearGradient colors={gradients.purpleLift} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.summary}>
        <View pointerEvents="none" style={styles.summaryGlow} />
        <Text style={styles.summaryLabel}>TOTAL CHARGED · SUCCESSFUL</Text>
        <Text style={styles.summaryValue}>{formatGHS(total)}</Text>
        <View style={styles.summaryRow}>
          <View>
            <Text style={styles.summarySmallLabel}>COMMISSION</Text>
            <Text style={styles.summarySmallValue}>{formatGHS(commission)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View>
            <Text style={styles.summarySmallLabel}>PAYMENTS</Text>
            <Text style={styles.summarySmallValue}>{successful.length}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View>
            <Text style={styles.summarySmallLabel}>RECORDS</Text>
            <Text style={styles.summarySmallValue}>{sorted.length}</Text>
          </View>
        </View>
        {isDemo ? (
          <View style={styles.simPill}>
            <Ionicons name="flask" size={9} color={colors.ink} />
            <Text style={styles.simText}>ALL RECORDS SIMULATED</Text>
          </View>
        ) : null}
      </LinearGradient>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsBleed} contentContainerStyle={styles.chips}>
        {FILTERS.map((item) => {
          const count = item.statuses ? sorted.filter((tx) => item.statuses?.includes(tx.status)).length : sorted.length;
          const selected = filter === item.key;
          return (
            <Pressable key={item.key} onPress={() => setFilter(item.key)} style={[styles.chip, selected && styles.chipActive]}>
              <Text style={[styles.chipText, selected && styles.chipTextActive]}>{item.label}</Text>
              <Text style={[styles.chipCount, selected && styles.chipCountActive]}>{count}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {visible.length > 0 ? (
        <View style={{ gap: 9 }}>
          {visible.map((transaction) => {
            const meta = TRANSACTION_STATUS_META[transaction.status];
            const network = NETWORKS.find((item) => item.code === transaction.channel) ?? NETWORKS[0];
            const message = data.messages.find((item) => item.id === transaction.messageId);
            return (
              <Pressable
                key={transaction.id}
                onPress={() => router.push(`/transaction/${transaction.id}`)}
                style={({ pressed }) => [styles.txCard, pressed && { opacity: 0.9 }]}
                accessibilityRole="button"
                accessibilityLabel={`Transaction ${transaction.reference}, ${formatGHS(transaction.grossAmountPesewas)}, ${meta.label}`}
              >
                <View style={[styles.networkIcon, { backgroundColor: network.tint }]}>
                  <Ionicons name="phone-portrait-outline" size={17} color={network.code === 'MTN' ? colors.warning : network.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.txTop}>
                    <Text style={styles.txPerson} numberOfLines={1}>{message?.recipient.fullName ?? 'Gift message'}</Text>
                    <Text style={styles.txAmount}>{formatGHS(transaction.grossAmountPesewas)}</Text>
                  </View>
                  <View style={styles.txMid}>
                    <Text style={styles.txRef}>{transaction.reference}</Text>
                    <Text style={styles.txDate}>{formatDateShort(transaction.createdAt)}</Text>
                  </View>
                  <View style={styles.txBottom}>
                    <Badge label={meta.label} tone={meta.tone} />
                    <Text style={styles.txGift}>Gift {formatGHSShort(transaction.giftAmountPesewas)}</Text>
                    {transaction.isSimulated ? (
                      <View style={styles.miniSim}>
                        <Text style={styles.miniSimText}>SIM</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.mutedLight} style={{ marginLeft: 6 }} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <EmptyState
          icon="receipt-outline"
          title="No transactions here"
          body="Successful, pending and failed payments will all appear in this history."
          actionLabel="Send a message"
          onAction={() => router.push('/templates?mode=send')}
        />
      )}

      <View style={styles.footerNote}>
        <Ionicons name="shield-checkmark-outline" size={12} color={colors.mutedLight} />
        <Text style={styles.footerText}>Every reference maps to exactly one payment attempt. Server verification is required before a message is released.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  topTitle: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.muted, letterSpacing: 0.4 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.7, color: colors.ink, marginTop: 4 },
  sub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 6 },
  summary: { borderRadius: radii.xxl, padding: 17, overflow: 'hidden', marginTop: 16 },
  summaryGlow: { position: 'absolute', right: -50, top: -60, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(246,185,0,0.13)' },
  summaryLabel: { fontFamily: fonts.bold, fontSize: 7.5, letterSpacing: 1.3, color: 'rgba(255,255,255,0.45)' },
  summaryValue: { fontFamily: fonts.display, fontSize: 33, letterSpacing: -0.8, color: colors.white, marginTop: 3 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12, paddingTop: 11, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
  summarySmallLabel: { fontFamily: fonts.bold, fontSize: 6.2, letterSpacing: 1, color: 'rgba(255,255,255,0.4)' },
  summarySmallValue: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.white, marginTop: 2 },
  summaryDivider: { width: 1, height: 20, backgroundColor: 'rgba(255,255,255,0.12)' },
  simPill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: colors.gold, borderRadius: radii.pill, paddingHorizontal: 7, paddingVertical: 3, marginTop: 11 },
  simText: { fontFamily: fonts.bold, fontSize: 6, letterSpacing: 0.8, color: colors.ink },
  chipsBleed: { marginHorizontal: -layout.screenPadding, marginTop: 14, marginBottom: 14 },
  chips: { paddingHorizontal: layout.screenPadding, gap: 7 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, borderRadius: radii.pill, paddingHorizontal: 11, paddingVertical: 7 },
  chipActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  chipText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.muted },
  chipTextActive: { color: colors.white },
  chipCount: { fontFamily: fonts.bold, fontSize: 8.5, color: colors.mutedLight },
  chipCountActive: { color: colors.gold },
  txCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, padding: 12 },
  networkIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  txTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  txPerson: { flex: 1, fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  txAmount: { fontFamily: fonts.extrabold, fontSize: 12.5, color: colors.ink },
  txMid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  txRef: { fontFamily: 'monospace', fontSize: 8, color: colors.mutedLight },
  txDate: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight },
  txBottom: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  txGift: { fontFamily: fonts.medium, fontSize: 8.5, color: colors.muted },
  miniSim: { backgroundColor: colors.surfaceAlt, borderRadius: 4, paddingHorizontal: 4, paddingVertical: 2 },
  miniSimText: { fontFamily: fonts.bold, fontSize: 5.8, letterSpacing: 0.7, color: colors.muted },
  footerNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, justifyContent: 'center', marginTop: 20 },
  footerText: { flex: 1, fontFamily: fonts.regular, fontSize: 8.5, lineHeight: 13, color: colors.mutedLight, textAlign: 'center' },
});
