import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Input } from '@/components/Input';
import { PageHeader, Screen } from '@/components/Screen';
import { Avatar, Badge, Button, InfoBanner, Surface } from '@/components/ui';
import { showConfirm, showInfo } from '@/lib/dialogs';
import { isValidEmail, isValidGhanaPhone, normalizeGhanaPhone } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';

export default function EditProfile() {
  const { user, updateProfile, isDemo } = useApp();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isValidGhanaPhone(phone)) {
      setError('Enter a valid Ghana Mobile Money number, e.g. 024 512 8890.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await updateProfile({ fullName: fullName.trim(), email: email.trim().toLowerCase(), phone: normalizeGhanaPhone(phone) });
      setSaved(true);
      showConfirm({
        title: 'Profile updated',
        message: isDemo ? 'Your personal details have been saved on this device.' : 'Your personal details have been saved to your UbuntuPay account.',
        confirmLabel: 'Done',
        onConfirm: () => router.back(),
      });
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <Screen>
        <PageHeader title="Personal details" onBack={() => router.back()} />
        <InfoBanner title="Sign in required" body="Sign in to edit your personal details." tone="purple" />
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader title="Personal details" subtitle="Used on your messages and receipts" onBack={() => router.back()} />

      <Surface style={styles.identity} padded={false}>
        <Avatar name={fullName || user.fullName} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={styles.identityName}>{fullName.trim() || user.fullName}</Text>
          <Text style={styles.identityEmail}>{email.trim() || user.email}</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
            {user.verified ? <Badge label="Verified" tone="green" icon="shield-checkmark" /> : null}
            {isDemo ? <Badge label="Demo account" tone="gold" /> : null}
          </View>
        </View>
      </Surface>

      {saved ? <InfoBanner title="Saved" body="Your details are up to date." tone="purple" icon="checkmark-circle-outline" style={{ marginTop: 10 }} /> : null}

      <Text style={styles.sectionLabel}>IDENTITY</Text>
      <Surface style={styles.form} padded={false}>
        <Input label="Full name" icon="person-outline" value={fullName} onChangeText={(text) => { setFullName(text); setSaved(false); setError(''); }} placeholder="Your full name" autoCapitalize="words" maxLength={70} required />
        <Input label="Email address" icon="mail-outline" value={email} onChangeText={(text) => { setEmail(text); setSaved(false); setError(''); }} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" required containerStyle={{ marginTop: 12 }} />
        <Input label="Mobile Money number" icon="call-outline" value={phone} onChangeText={(text) => { setPhone(text); setSaved(false); setError(''); }} placeholder="024 512 8890" keyboardType="phone-pad" helper="The wallet that sends your gifts." required containerStyle={{ marginTop: 12 }} />
      </Surface>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title={saving ? 'Saving…' : 'Save changes'} icon="checkmark" onPress={save} loading={saving} disabled={saving} fullWidth style={{ marginTop: 16 }} />

      <Text style={styles.sectionLabel}>ACCOUNT SECURITY</Text>
      <Surface style={styles.group} padded={false}>
        <SecurityRow
          icon="key-outline"
          title="Change password"
          hint={isDemo ? 'Demo account uses a shared sample password' : 'Use a unique, strong password'}
          onPress={() =>
            showInfo('Change password', isDemo ? 'The demo workspace password is fixed. Create your own account to choose a private password.' : 'For your security, passwords are hashed with bcrypt on the UbuntuPay API. Contact support to rotate your credentials.')
          }
        />
        <View style={styles.divider} />
        <SecurityRow icon="shield-checkmark-outline" title="Account verification" hint={user.verified ? 'Identity verified' : 'Verification pending'} onPress={() => showInfo('Account verification', user.verified ? 'Your account is verified. Verified accounts can send gifts up to GHS 1,000 per message.' : 'Complete verification from the UbuntuPay API to raise limits.')} />
        <View style={styles.divider} />
        <SecurityRow icon="trash-outline" title="Account removal" hint="Request deletion of your data" danger onPress={() => showInfo('Account removal', 'Account deletion is reviewed to meet financial record-keeping duties. Contact support to begin a request.')} />
      </Surface>

      <Surface style={styles.privacy} padded={false}>
        <Ionicons name="lock-closed" size={14} color={colors.purple} />
        <Text style={styles.privacyText}>
          Your personal data is used only to deliver messages and meet payment obligations. Signed-in details stay on this device in the demo.
        </Text>
      </Surface>
    </Screen>
  );
}

function SecurityRow({ icon, title, hint, onPress, danger }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; hint: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.canvas }]} accessibilityRole="button">
      <View style={[styles.rowIcon, danger && { backgroundColor: colors.dangerTint }]}>
        <Ionicons name={icon} size={16} color={danger ? colors.danger : colors.purple} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, danger && { color: colors.danger }]}>{title}</Text>
        <Text style={styles.rowHint}>{hint}</Text>
      </View>
      <Ionicons name="chevron-forward" size={15} color={colors.mutedLight} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: radii.xl, padding: 16 },
  identityName: { fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.3, color: colors.ink },
  identityEmail: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.muted, marginTop: 2 },
  sectionLabel: { fontFamily: fonts.bold, fontSize: 8.5, letterSpacing: 1.5, color: colors.mutedLight, marginTop: 20, marginBottom: 8, marginLeft: 4 },
  form: { borderRadius: radii.xl, padding: 14 },
  error: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.danger, marginTop: 9, marginLeft: 4 },
  group: { borderRadius: radii.xl, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, paddingVertical: 11 },
  rowIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 11, color: colors.ink },
  rowHint: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.muted, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.line, marginLeft: 55 },
  privacy: { flexDirection: 'row', gap: 9, borderRadius: radii.lg, padding: 13, marginTop: 18, backgroundColor: colors.purpleTint },
  privacyText: { flex: 1, fontFamily: fonts.regular, fontSize: 9, lineHeight: 14, color: colors.inkSoft },
});
