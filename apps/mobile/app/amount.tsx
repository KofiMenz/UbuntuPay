import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PageHeader, Screen } from '@/components/Screen';
import { Avatar, Button, InfoBanner, Surface } from '@/components/ui';
import { MAX_GIFT_PESEWAS, MIN_GIFT_PESEWAS, QUICK_AMOUNTS_PESEWAS, computeQuote } from '@/lib/constants';
import { amountToPesewas, formatAmountInput, formatGHS, formatPhone, isValidGift } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, gradients, radii } from '@/theme';

export default function Amount() {
  const { draft, updateDraft } = useApp();
  const [text, setText] = useState(draft.giftAmountPesewas > 0 ? String(draft.giftAmountPesewas / 100) : '');

  const pesewas = amountToPesewas(text);
  const valid = isValidGift(pesewas);
  const quote = pesewas > 0 ? computeQuote(pesewas) : null;

  const setAmount = (value: number) => {
    void Haptics.selectionAsync().catch(() => undefined);
    setText(String(value / 100));
    updateDraft({ giftAmountPesewas: value });
  };

  const onChange = (raw: string) => {
    const cleaned = formatAmountInput(raw);
    setText(cleaned);
    updateDraft({ giftAmountPesewas: amountToPesewas(cleaned) });
  };

  const continueNext = () => {
    if (!valid) return;
    router.push('/checkout');
  };

  return (
    <Screen>
      <PageHeader title="Gift amount" subtitle="The generosity part" onBack={() => router.back()} />

      <View style={styles.progress}>
        {['Amount', 'Payment', 'Delivered'].map((label, index) => (
          <View key={label} style={{ flex: 1 }}>
            <View style={[styles.progressDot, index === 0 ? styles.progressDotActive : null]}>
              {index === 0 ? <Text style={styles.progressNum}>1</Text> : <Text style={styles.progressNumMuted}>{index + 1}</Text>}
            </View>
            <Text style={[styles.progressLabel, index === 0 && styles.progressLabelActive]}>{label}</Text>
          </View>
        ))}
      </View>

      {draft.recipient ? (
        <View style={styles.recipientRow}>
          <Avatar name={draft.recipient.fullName} size={34} />
          <Text style={styles.recipientText}>
            A gift for <Text style={styles.recipientName}>{draft.recipient.fullName}</Text>
          </Text>
          <Text style={styles.recipientPhone}>{formatPhone(draft.recipient.phone)}</Text>
        </View>
      ) : null}

      <LinearGradient colors={gradients.purpleLift} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.amountCard}>
        <View pointerEvents="none" style={styles.amountGlow} />
        <View pointerEvents="none" style={styles.amountRing} />
        <Text style={styles.amountLabel}>CHOOSE A GIFT</Text>
        <View style={styles.amountRow}>
          <Text style={styles.currency}>GHS</Text>
          <TextInput
            value={text}
            onChangeText={onChange}
            placeholder="0.00"
            placeholderTextColor="rgba(255,255,255,0.35)"
            keyboardType="decimal-pad"
            style={styles.amountInput}
            maxLength={7}
            accessibilityLabel="Gift amount in Ghana Cedis"
          />
        </View>
        <View style={styles.amountRule} />
        <Text style={styles.amountHint}>Minimum GHS 10 · Maximum GHS 1,000</Text>
      </LinearGradient>

      <View style={styles.quickGrid}>
        {QUICK_AMOUNTS_PESEWAS.map((amount) => {
          const selected = pesewas === amount;
          return (
            <Pressable key={amount} onPress={() => setAmount(amount)} style={[styles.quick, selected && styles.quickSelected]} accessibilityRole="button" accessibilityState={{ selected }}>
              <Text style={[styles.quickText, selected && styles.quickTextSelected]}>GHS {amount / 100}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.customRow}>
        <Text style={styles.customLabel}>Or enter a custom amount</Text>
        <View style={styles.customField}>
          <Text style={styles.customCurrency}>GHS</Text>
          <TextInput
            value={text}
            onChangeText={onChange}
            placeholder="10.00"
            placeholderTextColor={colors.mutedLight}
            keyboardType="decimal-pad"
            style={styles.customInput}
            maxLength={7}
          />
        </View>
      </View>

      {text.length > 0 && !valid ? (
        <InfoBanner
          tone="danger"
          icon="alert-circle"
          title={pesewas < MIN_GIFT_PESEWAS ? 'Below the minimum gift' : 'Above the maximum gift'}
          body={`Gifts must be between ${formatGHS(MIN_GIFT_PESEWAS, { decimals: false })} and ${formatGHS(MAX_GIFT_PESEWAS, { decimals: false })}.`}
          style={{ marginTop: 4 }}
        />
      ) : null}

      {quote ? (
        <Surface style={styles.breakdown} padded={false}>
          <View style={styles.breakdownHead}>
            <Text style={styles.breakdownTitle}>Transparent breakdown</Text>
            <View style={styles.feePill}>
              <Text style={styles.feePillText}>10% SERVICE FEE</Text>
            </View>
          </View>
          <Line label="Gift your recipient receives" value={formatGHS(quote.giftAmountPesewas)} strong />
          <Line label="UbuntuPay service fee" value={formatGHS(quote.commissionPesewas)} />
          <Line label="Mobile money processing" value={formatGHS(quote.processingFeePesewas)} />
          <View style={styles.divider} />
          <Line label="Total charged" value={formatGHS(quote.totalChargedPesewas)} strong />
          <Text style={styles.feeNote}>Fees are calculated before checkout. Nothing is hidden later.</Text>
        </Surface>
      ) : (
        <View style={styles.tip}>
          <Ionicons name="heart-outline" size={15} color={colors.goldDeep} />
          <Text style={styles.tipText}>Even a small gift turns a message into a moment. GHS 10 is a lovely place to start.</Text>
        </View>
      )}

      <Button
        title={valid ? `Continue · ${formatGHS(quote?.totalChargedPesewas ?? pesewas)}` : 'Choose an amount'}
        icon="arrow-forward"
        onPress={continueNext}
        disabled={!valid}
        style={{ marginTop: 18 }}
      />

      <View style={styles.secureRow}>
        <Ionicons name="lock-closed-outline" size={11} color={colors.mutedLight} />
        <Text style={styles.secureText}>You will review and confirm this amount before any payment.</Text>
      </View>
    </Screen>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <Text style={[styles.lineLabel, strong && styles.lineLabelStrong]}>{label}</Text>
      <Text style={[styles.lineValue, strong && styles.lineValueStrong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  progressDot: { width: 23, height: 23, borderRadius: 12, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  progressDotActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  progressNum: { fontFamily: fonts.bold, fontSize: 10, color: colors.white },
  progressNumMuted: { fontFamily: fonts.bold, fontSize: 10, color: colors.mutedLight },
  progressLabel: { fontFamily: fonts.medium, fontSize: 9, color: colors.mutedLight, marginTop: 4 },
  progressLabelActive: { color: colors.ink, fontFamily: fonts.semibold },
  recipientRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  recipientText: { flex: 1, fontFamily: fonts.regular, fontSize: 11.5, color: colors.muted },
  recipientName: { fontFamily: fonts.bold, color: colors.ink },
  recipientPhone: { fontFamily: fonts.medium, fontSize: 9, color: colors.mutedLight },
  amountCard: { borderRadius: radii.xxl, padding: 20, overflow: 'hidden', alignItems: 'center' },
  amountGlow: { position: 'absolute', top: -70, right: -50, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(246,185,0,0.14)' },
  amountRing: { position: 'absolute', bottom: -100, left: -50, width: 200, height: 200, borderRadius: 100, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  amountLabel: { fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.7, color: 'rgba(255,255,255,0.5)' },
  amountRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', marginTop: 10 },
  currency: { fontFamily: fonts.bold, fontSize: 15, color: colors.gold, marginTop: 12, marginRight: 7 },
  amountInput: { fontFamily: fonts.display, fontSize: 54, lineHeight: 62, letterSpacing: -1.5, color: colors.white, textAlign: 'center', minWidth: 110, padding: 0 },
  amountRule: { width: 90, height: 2, backgroundColor: 'rgba(246,185,0,0.55)', borderRadius: 1, marginTop: 2 },
  amountHint: { fontFamily: fonts.medium, fontSize: 9, color: 'rgba(255,255,255,0.45)', marginTop: 10 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 14 },
  quick: { width: '31.7%', flexGrow: 1, height: 43, borderRadius: radii.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  quickSelected: { backgroundColor: colors.purpleTint, borderColor: colors.purple },
  quickText: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.inkSoft },
  quickTextSelected: { color: colors.purple },
  customRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  customLabel: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.muted },
  customField: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, borderRadius: radii.sm, paddingHorizontal: 10, height: 40, width: 130 },
  customCurrency: { fontFamily: fonts.bold, fontSize: 9.5, color: colors.muted },
  customInput: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: colors.ink, paddingVertical: 0, textAlign: 'right' },
  breakdown: { borderRadius: radii.xl, padding: 15, marginTop: 14 },
  breakdownHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  breakdownTitle: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink },
  feePill: { backgroundColor: colors.goldTint, borderRadius: radii.pill, paddingHorizontal: 7, paddingVertical: 3 },
  feePillText: { fontFamily: fonts.bold, fontSize: 6.5, letterSpacing: 0.8, color: colors.warning },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 5 },
  lineLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  lineLabelStrong: { fontFamily: fonts.semibold, color: colors.inkSoft },
  lineValue: { fontFamily: fonts.medium, fontSize: 11.5, color: colors.inkSoft },
  lineValueStrong: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.ink },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 6 },
  feeNote: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight, marginTop: 7 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginTop: 14, backgroundColor: colors.goldTint, borderRadius: radii.md, padding: 11 },
  tipText: { flex: 1, fontFamily: fonts.regular, fontSize: 9.5, lineHeight: 14, color: colors.warning },
  secureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 12 },
  secureText: { fontFamily: fonts.regular, fontSize: 9, color: colors.mutedLight },
});
