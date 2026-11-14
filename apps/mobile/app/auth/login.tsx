import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LogoMark } from '@/components/Logo';
import { Input } from '@/components/Input';
import { PageHeader, Screen } from '@/components/Screen';
import { Button, InfoBanner } from '@/components/ui';
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/data/demo';
import { showInfo } from '@/lib/dialogs';
import { errorMessage } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, gradients, radii, shadows } from '@/theme';

export default function Login() {
  const { login, loginDemo } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'form' | 'demo' | null>(null);

  const submit = async () => {
    setError(null);
    setBusy('form');
    try {
      await login(email, password);
      router.replace('/(tabs)');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const useDemo = async () => {
    setError(null);
    setBusy('demo');
    try {
      await loginDemo();
      router.replace('/(tabs)');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen>
      <PageHeader />
      <View style={styles.head}>
        <View style={styles.markWrap}>
          <View style={styles.markHalo} />
          <LogoMark size={62} />
        </View>
        <Text style={styles.eyebrow}>Welcome back</Text>
        <Text style={styles.title}>Sign in to your{'\n'}UbuntuPay circle.</Text>
        <Text style={styles.sub}>Pick up your messages, gifts and delivery updates.</Text>
      </View>

      <LinearGradient colors={gradients.purpleLift} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.demoCard}>
        <View style={styles.demoGlow} />
        <View style={styles.demoTop}>
          <View style={styles.demoPill}>
            <View style={styles.demoDot} />
            <Text style={styles.demoPillText}>DEMO WORKSPACE</Text>
          </View>
          <Ionicons name="sparkles" size={16} color={colors.gold} />
        </View>
        <Text style={styles.demoTitle}>Explore with sample data</Text>
        <Text style={styles.demoBody}>Every payment in the demo is a clearly labelled simulation — no real money moves.</Text>
        <View style={styles.credentials}>
          <View style={styles.credentialRow}>
            <Text style={styles.credentialLabel}>EMAIL</Text>
            <Text style={styles.credentialValue}>{DEMO_EMAIL}</Text>
          </View>
          <View style={styles.credentialDivider} />
          <View style={styles.credentialRow}>
            <Text style={styles.credentialLabel}>PASSWORD</Text>
            <Text style={styles.credentialValue}>{DEMO_PASSWORD}</Text>
          </View>
        </View>
        <Pressable onPress={useDemo} disabled={busy !== null} style={({ pressed }) => [styles.demoButton, pressed && { opacity: 0.85 }]} accessibilityRole="button">
          <Text style={styles.demoButtonText}>{busy === 'demo' ? 'Opening demo…' : 'Enter demo workspace'}</Text>
          <Ionicons name="arrow-forward" size={15} color={colors.ink} />
        </Pressable>
      </LinearGradient>

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerLabel}>OR SIGN IN WITH EMAIL</Text>
        <View style={styles.dividerLine} />
      </View>

      {error ? <InfoBanner tone="danger" icon="alert-circle" title="Could not sign in" body={error} style={{ marginBottom: 14 }} /> : null}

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
      />
      <Input
        label="Password"
        icon="lock-closed-outline"
        placeholder="Your password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      <Pressable
        style={styles.forgot}
        accessibilityRole="button"
        onPress={() =>
          showInfo('Password reset', 'Password reset is not available in this build. In production a secure single-use reset link is sent by email.')
        }
      >
        <Text style={styles.forgotText}>Forgot password?</Text>
      </Pressable>

      <Button title="Sign in securely" icon="lock-closed" onPress={submit} loading={busy === 'form'} disabled={busy !== null} />

      <View style={styles.registerRow}>
        <Text style={styles.registerPrompt}>New to UbuntuPay?</Text>
        <Pressable onPress={() => router.replace('/auth/register')} hitSlop={8} accessibilityRole="button">
          <Text style={styles.registerLink}>Create an account</Text>
        </Pressable>
      </View>

      <View style={styles.security}>
        <Ionicons name="shield-checkmark-outline" size={13} color={colors.muted} />
        <Text style={styles.securityText}>Passwords are hashed with bcrypt on the UbuntuPay API. Payments are verified server-side before any message is released.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', marginTop: 6, marginBottom: 26 },
  markWrap: { alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  markHalo: { position: 'absolute', width: 92, height: 92, borderRadius: 46, backgroundColor: colors.purpleTint },
  eyebrow: { fontFamily: fonts.bold, fontSize: 9.5, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep, marginBottom: 8 },
  title: { fontFamily: fonts.display, fontSize: 31, lineHeight: 36, letterSpacing: -0.7, color: colors.ink, textAlign: 'center' },
  sub: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.muted, textAlign: 'center', marginTop: 8, maxWidth: 320 },
  demoCard: { borderRadius: radii.xl, padding: 17, overflow: 'hidden', ...shadows.lifted },
  demoGlow: { position: 'absolute', top: -50, right: -30, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(246,185,0,0.14)' },
  demoTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  demoPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radii.pill },
  demoDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.gold },
  demoPillText: { fontFamily: fonts.bold, fontSize: 7.5, letterSpacing: 1.1, color: 'rgba(255,255,255,0.78)' },
  demoTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.white, marginTop: 10 },
  demoBody: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 17, color: 'rgba(255,255,255,0.6)', marginTop: 3, maxWidth: 310 },
  credentials: { marginTop: 13, borderRadius: radii.md, backgroundColor: 'rgba(10,3,22,0.26)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 11 },
  credentialRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  credentialLabel: { fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1, color: 'rgba(255,255,255,0.4)' },
  credentialValue: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.white },
  credentialDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  demoButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 13, backgroundColor: colors.gold, borderRadius: radii.md, height: 42 },
  demoButtonText: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 22 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.line },
  dividerLabel: { fontFamily: fonts.semibold, fontSize: 8, letterSpacing: 1.2, color: colors.mutedLight },
  forgot: { alignSelf: 'flex-end', marginTop: -6, marginBottom: 18 },
  forgotText: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.purple },
  registerRow: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 18 },
  registerPrompt: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  registerLink: { fontFamily: fonts.bold, fontSize: 12, color: colors.purple },
  security: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, justifyContent: 'center', marginTop: 26, paddingHorizontal: 10 },
  securityText: { flex: 1, fontFamily: fonts.regular, fontSize: 9.5, lineHeight: 14, color: colors.mutedLight, textAlign: 'center' },
});
