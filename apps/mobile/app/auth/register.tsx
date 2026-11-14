import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Input } from '@/components/Input';
import { PageHeader, Screen } from '@/components/Screen';
import { Button, InfoBanner } from '@/components/ui';
import { showInfo } from '@/lib/dialogs';
import { errorMessage, isValidEmail, isValidGhanaPhone, normalizeGhanaPhone } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';

interface FieldErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirm?: string;
}

export default function Register() {
  const { register } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  }, [password]);

  const strengthLabel = ['Too short', 'Weak', 'Fair', 'Strong', 'Excellent'][strength];

  const submit = async () => {
    const next: FieldErrors = {};
    if (fullName.trim().split(/\s+/).length < 2) next.fullName = 'Enter your first and last name.';
    if (!isValidEmail(email.trim())) next.email = 'Enter a valid email address.';
    if (!isValidGhanaPhone(normalizeGhanaPhone(phone))) next.phone = 'Enter a valid Ghana mobile number.';
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    if (confirm !== password) next.confirm = 'Passwords do not match.';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) return;
    if (!accepted) {
      setFormError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }
    setBusy(true);
    try {
      await register({ fullName, email, phone, password });
      router.replace('/(tabs)');
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <PageHeader />
      <Text style={styles.eyebrow}>Join UbuntuPay</Text>
      <Text style={styles.title}>Create your{'\n'}sending profile.</Text>
      <Text style={styles.sub}>One account for messages, gifts and delivery tracking across Ghana.</Text>

      {formError ? <InfoBanner tone="danger" icon="alert-circle" title="Check your details" body={formError} style={{ marginTop: 18 }} /> : null}

      <View style={{ marginTop: formError ? 16 : 24 }}>
        <Input
          label="Full name"
          icon="person-outline"
          placeholder="Ama Mensah"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          textContentType="name"
          error={errors.fullName}
          required
        />
        <Input
          label="Email address"
          icon="mail-outline"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="emailAddress"
          error={errors.email}
          required
        />
        <Input
          label="Mobile number"
          icon="call-outline"
          placeholder="024 123 4567"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          error={errors.phone}
          helper="Ghana MTN, Telecel or AT number. Used for sending updates."
          required
        />
        <Input
          label="Password"
          icon="lock-closed-outline"
          placeholder="At least 8 characters"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          textContentType="newPassword"
          error={errors.password}
          required
        />
        {password.length > 0 ? (
          <View style={styles.strength}>
            <View style={styles.strengthBars}>
              {[0, 1, 2, 3].map((bar) => (
                <View key={bar} style={[styles.strengthBar, bar < strength && { backgroundColor: strength < 2 ? colors.danger : strength < 3 ? colors.gold : colors.success }]} />
              ))}
            </View>
            <Text style={styles.strengthText}>{strengthLabel}</Text>
          </View>
        ) : null}
        <Input
          label="Confirm password"
          icon="checkmark-circle-outline"
          placeholder="Repeat your password"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          autoCapitalize="none"
          textContentType="newPassword"
          error={errors.confirm}
          required
        />
      </View>

      <Pressable style={styles.termsRow} onPress={() => setAccepted((value) => !value)} accessibilityRole="checkbox" accessibilityState={{ checked: accepted }}>
        <View style={[styles.checkbox, accepted && styles.checkboxActive]}>
          {accepted ? <Ionicons name="checkmark" size={13} color={colors.white} /> : null}
        </View>
        <Text style={styles.termsText}>
          I agree to the{' '}
          <Text style={styles.termsLink} onPress={() => showInfo('Terms of Service', 'UbuntuPay terms are provided by MindsEYE Cr8tive Ltd, Accra. Accounts must provide accurate details and use the service lawfully.')}>
            Terms of Service
          </Text>{' '}
          and{' '}
          <Text style={styles.termsLink} onPress={() => showInfo('Privacy Policy', 'Account data is encrypted in transit and at rest under Ghana data-protection rules, access is role-controlled, and records are retained only as long as needed to deliver messages and meet financial obligations.')}>
            Privacy Policy
          </Text>
          .
        </Text>
      </Pressable>

      <Button title="Create account" icon="arrow-forward" onPress={submit} loading={busy} disabled={busy} style={{ marginTop: 18 }} />

      <View style={styles.loginRow}>
        <Text style={styles.loginPrompt}>Already registered?</Text>
        <Pressable onPress={() => router.replace('/auth/login')} hitSlop={8} accessibilityRole="button">
          <Text style={styles.loginLink}>Sign in</Text>
        </Pressable>
      </View>

      <View style={styles.assurance}>
        <Ionicons name="shield-checkmark" size={15} color={colors.goldDeep} />
        <Text style={styles.assuranceText}>Your details are stored securely. No card details are ever saved in the app.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.bold, fontSize: 9.5, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep, marginTop: 6 },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 37, letterSpacing: -0.7, color: colors.ink, marginTop: 7 },
  sub: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.muted, marginTop: 8, maxWidth: 340 },
  strength: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: -7, marginBottom: 16 },
  strengthBars: { flexDirection: 'row', gap: 4, flex: 1 },
  strengthBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.line },
  strengthText: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.muted },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginTop: 2 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkboxActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  termsText: { flex: 1, fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 18, color: colors.muted },
  termsLink: { fontFamily: fonts.semibold, color: colors.purple },
  loginRow: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 16 },
  loginPrompt: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  loginLink: { fontFamily: fonts.bold, fontSize: 12, color: colors.purple },
  assurance: { flexDirection: 'row', alignItems: 'center', gap: 7, justifyContent: 'center', marginTop: 22, backgroundColor: colors.goldTint, borderRadius: radii.md, paddingVertical: 10, paddingHorizontal: 12 },
  assuranceText: { fontFamily: fonts.medium, fontSize: 9.8, color: colors.warning, flex: 1 },
});
