import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Input } from '@/components/Input';
import { PageHeader, Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Avatar, Button, InfoBanner, StepProgress } from '@/components/ui';
import { NETWORKS } from '@/lib/constants';
import { formatPhone, isValidEmail, isValidGhanaPhone, networkFromPhone, normalizeGhanaPhone } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';
import type { NetworkCode } from '@/types';

const STEPS = ['Words', 'Media', 'Recipient', 'Review'] as const;

export default function ComposeRecipient() {
  const { draft, data, setDraftRecipient, saveRecipient } = useApp();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [network, setNetwork] = useState<NetworkCode>('MTN');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openSheet = () => {
    setName('');
    setPhone('');
    setEmail('');
    setNetwork('MTN');
    setFormError(null);
    setSheetOpen(true);
  };

  const addRecipient = async () => {
    if (name.trim().split(/\s+/).length < 2) {
      setFormError('Enter the recipient’s first and last name.');
      return;
    }
    if (!isValidGhanaPhone(normalizeGhanaPhone(phone))) {
      setFormError('Enter a valid Ghana mobile number.');
      return;
    }
    if (email.trim() && !isValidEmail(email.trim())) {
      setFormError('Enter a valid email address, or leave it blank.');
      return;
    }
    setSaving(true);
    try {
      const recipient = await saveRecipient({
        fullName: name,
        phone,
        network,
        email: email.trim() || undefined,
      });
      setDraftRecipient(recipient);
      setSheetOpen(false);
      setError(null);
    } catch {
      setFormError('Could not save this recipient. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const continueNext = () => {
    if (!draft.recipient) {
      setError('Choose who will receive this message.');
      return;
    }
    setError(null);
    router.push('/compose/preview');
  };

  const selectedId = draft.recipient?.id;

  return (
    <Screen>
      <PageHeader title="Recipient" subtitle="Step 3 · Who receives this" onBack={() => router.back()} />
      <StepProgress current={3} labels={STEPS} />

      <Text style={styles.eyebrow}>Your circle</Text>
      <Text style={styles.title}>Who is this{'\n'}message for?</Text>
      <Text style={styles.sub}>Choose someone saved, or add a new recipient. They will receive an SMS with a private link.</Text>

      {error ? <InfoBanner tone="danger" icon="alert-circle" title="Choose a recipient" body={error} style={{ marginTop: 16 }} /> : null}

      {draft.recipient ? (
        <View style={styles.selectedStrip}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.selectedText}>
            Sending to <Text style={styles.selectedName}>{draft.recipient.fullName}</Text> · {draft.recipient.network === 'MTN' ? 'MTN MoMo' : draft.recipient.network === 'TELECEL' ? 'Telecel Cash' : 'AT Money'}
          </Text>
        </View>
      ) : null}

      <View style={styles.listHead}>
        <Text style={styles.listTitle}>Saved recipients</Text>
        <Text style={styles.listCount}>{data.recipients.length}</Text>
      </View>

      <View style={{ gap: 9 }}>
        {data.recipients.map((recipient) => {
          const selected = selectedId === recipient.id;
          const meta = NETWORKS.find((item) => item.code === recipient.network) ?? NETWORKS[0];
          return (
            <Pressable
              key={recipient.id}
              onPress={() => {
                setDraftRecipient(recipient);
                setError(null);
              }}
              style={[styles.recipientCard, selected && styles.recipientCardSelected]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <Avatar name={recipient.fullName} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={styles.recipientName}>{recipient.fullName}</Text>
                <View style={styles.recipientMeta}>
                  <Text style={styles.recipientPhone}>{formatPhone(recipient.phone)}</Text>
                  <View style={[styles.networkPill, { backgroundColor: meta.tint }]}>
                    <View style={[styles.networkDot, { backgroundColor: meta.color }]} />
                    <Text style={[styles.networkPillText, { color: meta.code === 'MTN' ? colors.warning : meta.color }]}>{meta.name}</Text>
                  </View>
                </View>
              </View>
              <View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.radioInner} /> : null}</View>
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={openSheet} style={styles.addRow} accessibilityRole="button">
        <View style={styles.addIcon}>
          <Ionicons name="person-add-outline" size={18} color={colors.purple} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.addTitle}>Add a new recipient</Text>
          <Text style={styles.addBody}>Save their name, mobile money network and email.</Text>
        </View>
        <Ionicons name="add" size={19} color={colors.purple} />
      </Pressable>

      <InfoBanner
        tone="blue"
        icon="chatbubble-ellipses-outline"
        title="They will be notified by SMS"
        body="The SMS contains a private delivery link. Their number is never shown publicly."
        style={{ marginTop: 18 }}
      />

      <Button title="Review message" iconRight="arrow-forward" onPress={continueNext} style={{ marginTop: 20 }} />
      {draft.recipient ? (
        <Text style={styles.confirmHint}>Name placeholders have been filled with {draft.recipient.fullName.split(' ')[0]}’s first name.</Text>
      ) : null}

      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="New recipient"
        subtitle="Saved to your circle for next time."
        footer={<Button title="Save recipient" icon="checkmark" onPress={addRecipient} loading={saving} disabled={saving} />}
      >
        {formError ? <InfoBanner tone="danger" icon="alert-circle" title="Check their details" body={formError} style={{ marginBottom: 14 }} /> : null}
        <Input label="Full name" icon="person-outline" placeholder="Efua Asante" value={name} onChangeText={setName} autoCapitalize="words" />
        <Input label="Mobile number" icon="call-outline" placeholder="020 123 4567" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Text style={styles.fieldLabel}>MOBILE MONEY NETWORK</Text>
        <View style={styles.networkRow}>
          {NETWORKS.map((item) => {
            const active = network === item.code;
            return (
              <Pressable key={item.code} onPress={() => setNetwork(item.code)} style={[styles.networkChip, active && { borderColor: item.color, backgroundColor: item.tint }]}>
                <View style={[styles.networkDot, { backgroundColor: item.color }]} />
                <Text style={[styles.networkChipText, active && { color: colors.ink }]}>{item.short}</Text>
              </Pressable>
            );
          })}
        </View>
        <Input label="Email (optional)" icon="mail-outline" placeholder="efua@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Pressable onPress={() => setNetwork(networkFromPhone(phone))} style={styles.detect} accessibilityRole="button">
          <Ionicons name="sparkles-outline" size={12} color={colors.purple} />
          <Text style={styles.detectText}>Detect network automatically from the number</Text>
        </Pressable>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep },
  title: { fontFamily: fonts.display, fontSize: 31, lineHeight: 35, letterSpacing: -0.7, color: colors.ink, marginTop: 5 },
  sub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 7, maxWidth: 340 },
  selectedStrip: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, backgroundColor: colors.successTint, borderRadius: radii.md, padding: 10, marginTop: 14 },
  selectedText: { flex: 1, fontFamily: fonts.regular, fontSize: 10.5, lineHeight: 15, color: colors.success },
  selectedName: { fontFamily: fonts.bold },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 10 },
  listTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.ink, letterSpacing: -0.3 },
  listCount: { fontFamily: fonts.semibold, fontSize: 10, color: colors.muted },
  recipientCard: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1.2, borderColor: colors.line, padding: 11 },
  recipientCardSelected: { borderColor: colors.purple, backgroundColor: '#FDFCFF' },
  recipientName: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink },
  recipientMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  recipientPhone: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.muted },
  networkPill: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: radii.pill, paddingHorizontal: 6, paddingVertical: 2.5 },
  networkDot: { width: 5, height: 5, borderRadius: 3 },
  networkPillText: { fontFamily: fonts.semibold, fontSize: 7.5 },
  radio: { width: 21, height: 21, borderRadius: 11, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: colors.purple },
  radioInner: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.purple },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 14, borderRadius: radii.lg, borderWidth: 1.3, borderStyle: 'dashed', borderColor: 'rgba(75,12,145,0.25)', padding: 12 },
  addIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  addTitle: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  addBody: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.muted, marginTop: 2 },
  confirmHint: { fontFamily: fonts.regular, fontSize: 9, color: colors.mutedLight, textAlign: 'center', marginTop: 10 },
  fieldLabel: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.8, color: colors.inkSoft, marginBottom: 7 },
  networkRow: { flexDirection: 'row', gap: 7, marginBottom: 16 },
  networkChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, height: 42, borderRadius: radii.sm, borderWidth: 1.2, borderColor: colors.line, backgroundColor: colors.surface },
  networkChipText: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.muted },
  detect: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingBottom: 4 },
  detectText: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.purple },
});
