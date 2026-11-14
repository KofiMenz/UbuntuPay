import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Input } from '@/components/Input';
import { PageHeader, Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Avatar, Badge, Button, EmptyState, Surface } from '@/components/ui';
import { NETWORKS } from '@/lib/constants';
import { showConfirm } from '@/lib/dialogs';
import { formatPhone, isValidGhanaPhone, networkFromPhone, normalizeGhanaPhone } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';
import type { NetworkCode, Recipient } from '@/types';

export default function Recipients() {
  const { data, saveRecipient, deleteRecipient, startDraft, setDraftRecipient, findRecipientByPhone } = useApp();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Recipient | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', network: 'MTN' as NetworkCode, email: '', relationship: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const recipients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...data.recipients]
      .filter((item) => !q || item.fullName.toLowerCase().includes(q) || normalizeGhanaPhone(item.phone).includes(q.replace(/\s/g, '')))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [data.recipients, query]);

  const openNew = () => {
    setEditing(null);
    setForm({ fullName: '', phone: '', network: 'MTN', email: '', relationship: '' });
    setError('');
    setOpen(true);
  };

  const openEdit = (recipient: Recipient) => {
    setEditing(recipient);
    setForm({ fullName: recipient.fullName, phone: recipient.phone, network: recipient.network, email: recipient.email ?? '', relationship: recipient.relationship ?? '' });
    setError('');
    setOpen(true);
  };

  const submit = async () => {
    if (form.fullName.trim().length < 2) {
      setError('Enter the recipient’s full name.');
      return;
    }
    if (!isValidGhanaPhone(form.phone)) {
      setError('Enter a valid Ghana Mobile Money number.');
      return;
    }
    const normalized = normalizeGhanaPhone(form.phone);
    const existing = findRecipientByPhone(normalized);
    if (existing && existing.id !== editing?.id) {
      setError(`${existing.fullName} already uses this number. Edit that recipient instead.`);
      return;
    }
    setError('');
    setSaving(true);
    try {
      await saveRecipient({
        id: editing?.id,
        fullName: form.fullName.trim(),
        phone: normalized,
        network: form.network,
        email: form.email.trim() || undefined,
        relationship: form.relationship.trim() || undefined,
      });
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const send = (recipient: Recipient) => {
    startDraft();
    setDraftRecipient(recipient);
    router.push('/templates?mode=send');
  };

  const confirmDelete = (recipient: Recipient) => {
    showConfirm({
      title: 'Remove recipient?',
      message: `${recipient.fullName} will be removed from your saved recipients. Past messages are not affected.`,
      confirmLabel: 'Remove',
      cancelLabel: 'Keep',
      destructive: true,
      onConfirm: async () => {
        await deleteRecipient(recipient.id);
        setOpen(false);
      },
    });
  };

  return (
    <Screen>
      <PageHeader
        title="Recipients"
        subtitle="The people you send to"
        onBack={() => router.back()}
        right={
          <Pressable onPress={openNew} style={styles.addButton} accessibilityRole="button" accessibilityLabel="Add recipient">
            <Ionicons name="add" size={20} color={colors.ink} />
          </Pressable>
        }
      />

      <Input label="" icon="search" value={query} onChangeText={setQuery} placeholder="Search by name or Mobile Money number" autoCapitalize="none" containerStyle={{ marginBottom: 4 }} />

      <View style={styles.countRow}>
        <Text style={styles.countText}>{recipients.length} saved {recipients.length === 1 ? 'recipient' : 'recipients'}</Text>
        <Pressable onPress={openNew} style={styles.textButton} accessibilityRole="button">
          <Ionicons name="person-add-outline" size={13} color={colors.purple} />
          <Text style={styles.textButtonLabel}>Add new</Text>
        </Pressable>
      </View>

      {recipients.length === 0 ? (
        <Surface style={{ borderRadius: radii.xl }}>
          <EmptyState
            icon={query ? 'search-outline' : 'people-outline'}
            title={query ? 'No matching recipients' : 'No saved recipients yet'}
            body={query ? 'Try a different name or phone number.' : 'Add someone once, then send to them in a couple of taps.'}
            actionLabel={query ? 'Clear search' : 'Add a recipient'}
            onAction={query ? () => setQuery('') : openNew}
          />
        </Surface>
      ) : (
        <View style={{ gap: 9 }}>
          {recipients.map((recipient) => (
            <RecipientCard key={recipient.id} recipient={recipient} onPress={() => openEdit(recipient)} onSend={() => send(recipient)} />
          ))}
        </View>
      )}

      <Surface style={styles.note} padded={false}>
        <Ionicons name="information-circle-outline" size={15} color={colors.purple} />
        <Text style={styles.noteText}>
          Gifts are sent to the recipient’s Mobile Money wallet. Double-check the number and network before paying — Mobile Money transfers cannot be recalled.
        </Text>
      </Surface>

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit recipient' : 'New recipient'}
        subtitle={editing ? 'Update their details' : 'Saved for faster checkout later'}
        footer={<Button title={saving ? 'Saving…' : editing ? 'Save recipient' : 'Save recipient'} onPress={submit} loading={saving} disabled={saving} fullWidth />}
      >
        <Input label="Full name" value={form.fullName} onChangeText={(text) => { setForm((prev) => ({ ...prev, fullName: text })); setError(''); }} placeholder="e.g. Kojo Boateng" autoCapitalize="words" maxLength={70} required />
        <Input
          label="Mobile Money number"
          value={form.phone}
          onChangeText={(text) => {
            setForm((prev) => ({ ...prev, phone: text, network: text.replace(/\D/g, '').length >= 4 ? networkFromPhone(text) : prev.network }));
            setError('');
          }}
          placeholder="024 512 8890"
          keyboardType="phone-pad"
          helper="MTN MoMo, Telecel Cash or AT Money"
          required
          containerStyle={{ marginTop: 12 }}
        />

        <Text style={styles.fieldLabel}>Network</Text>
        <View style={styles.networks}>
          {NETWORKS.map((network) => {
            const active = form.network === network.code;
            return (
              <Pressable
                key={network.code}
                onPress={() => setForm((prev) => ({ ...prev, network: network.code }))}
                style={[styles.networkChip, active && { borderColor: network.color, backgroundColor: network.tint }]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <View style={[styles.networkDot, { backgroundColor: network.color }]} />
                <Text style={[styles.networkLabel, active && { color: colors.ink }]}>{network.short}</Text>
              </Pressable>
            );
          })}
        </View>

        <Input label="Email (optional)" value={form.email} onChangeText={(text) => setForm((prev) => ({ ...prev, email: text }))} placeholder="For an email copy of the message" keyboardType="email-address" autoCapitalize="none" containerStyle={{ marginTop: 12 }} />
        <Input label="Relationship (optional)" value={form.relationship} onChangeText={(text) => setForm((prev) => ({ ...prev, relationship: text }))} placeholder="e.g. Brother, colleague, mentor" maxLength={40} containerStyle={{ marginTop: 12 }} />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {editing ? (
          <Pressable onPress={() => confirmDelete(editing)} style={styles.deleteRow} accessibilityRole="button">
            <Ionicons name="trash-outline" size={14} color={colors.danger} />
            <Text style={styles.deleteText}>Remove {editing.fullName.split(' ')[0]}</Text>
          </Pressable>
        ) : null}
      </Sheet>
    </Screen>
  );
}

function RecipientCard({ recipient, onPress, onSend }: { recipient: Recipient; onPress: () => void; onSend: () => void }) {
  const network = NETWORKS.find((item) => item.code === recipient.network);
  return (
    <Surface style={styles.card} padded={false}>
      <View style={styles.cardInner}>
        <Pressable
          onPress={onPress}
          style={({ pressed }) => [styles.cardMain, pressed && { opacity: 0.75 }]}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${recipient.fullName}`}
        >
          <Avatar name={recipient.fullName} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{recipient.fullName}</Text>
            <Text style={styles.phone}>{formatPhone(recipient.phone)}</Text>
            <View style={styles.tags}>
              <Badge label={network?.short ?? recipient.network} tone={recipient.network === 'MTN' ? 'gold' : recipient.network === 'TELECEL' ? 'red' : 'blue'} />
              {recipient.relationship ? <Text style={styles.relation}>{recipient.relationship}</Text> : null}
            </View>
          </View>
        </Pressable>
        <Pressable onPress={onSend} style={styles.sendPill} accessibilityRole="button" accessibilityLabel={`Send a message to ${recipient.fullName}`}>
          <Ionicons name="gift" size={12} color={colors.ink} />
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  addButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, marginBottom: 9, paddingHorizontal: 2 },
  countText: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.muted },
  textButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  textButtonLabel: { fontFamily: fonts.bold, fontSize: 9.5, color: colors.purple },
  card: { borderRadius: radii.xl, overflow: 'hidden' },
  cardInner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  cardMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  name: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  phone: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.muted, marginTop: 1 },
  tags: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 },
  relation: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight },
  sendPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.gold, borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 6 },
  sendText: { fontFamily: fonts.bold, fontSize: 9, color: colors.ink },
  note: { flexDirection: 'row', gap: 9, borderRadius: radii.lg, padding: 13, marginTop: 18, backgroundColor: colors.purpleTint },
  noteText: { flex: 1, fontFamily: fonts.regular, fontSize: 9, lineHeight: 14.5, color: colors.inkSoft },
  fieldLabel: { fontFamily: fonts.bold, fontSize: 8.5, letterSpacing: 1.4, color: colors.muted, textTransform: 'uppercase', marginTop: 14, marginBottom: 7 },
  networks: { flexDirection: 'row', gap: 7 },
  networkChip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingVertical: 9 },
  networkDot: { width: 7, height: 7, borderRadius: 4 },
  networkLabel: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.muted },
  error: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.danger, marginTop: 10 },
  deleteRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 16, paddingVertical: 8 },
  deleteText: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.danger },
});
