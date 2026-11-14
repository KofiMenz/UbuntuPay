import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { LogoMark } from '@/components/Logo';
import { PageHeader, Screen } from '@/components/Screen';
import { Badge, Surface } from '@/components/ui';
import { showConfirm, showInfo } from '@/lib/dialogs';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';
import type { Preferences } from '@/types';

export default function Settings() {
  const { prefs, updatePreferences, isDemo, paymentsSimulated, resetDemoData, logout, user } = useApp();

  const toggle = (key: keyof Preferences) => (value: boolean) => {
    void updatePreferences({ [key]: value });
  };

  const reset = () => {
    showConfirm({
      title: 'Reset demo data?',
      message: 'This restores the sample messages, recipients and simulated transactions. Your account stays signed in.',
      confirmLabel: 'Reset',
      destructive: true,
      onConfirm: async () => {
        await resetDemoData();
        router.replace('/(tabs)');
      },
    });
  };

  const signOut = () => {
    showConfirm({
      title: 'Sign out?',
      message: isDemo ? 'Your demo messages stay safely stored on this device.' : 'You will need to sign in again to send messages.',
      confirmLabel: 'Sign out',
      destructive: true,
      onConfirm: async () => {
        await logout();
        router.replace('/auth/welcome');
      },
    });
  };

  return (
    <Screen>
      <PageHeader title="Settings" subtitle={isDemo ? 'Demo workspace' : 'Your preferences'} />

      <Text style={styles.sectionLabel}>PAYMENT MODE</Text>
      <Surface style={styles.paymentCard} padded={false}>
        <View style={styles.paymentTop}>
          <View style={styles.paymentIcon}>
            <Ionicons name="flask-outline" size={19} color={colors.purple} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.paymentTitle}>
              {isDemo ? 'Simulated Paystack' : paymentsSimulated ? 'Simulation mode' : 'Live Paystack'}
            </Text>
            <Text style={styles.paymentBody}>
              {isDemo
                ? 'Payments and delivery in this build are clearly labelled simulations. No real funds move.'
                : paymentsSimulated
                  ? 'The API is running with PAYMENT_MODE=simulation. Every payment is labelled simulated and no real funds move.'
                  : 'Payments are charged through Paystack mobile money and verified server-side before any message is released.'}
            </Text>
          </View>
          <Badge label={isDemo || paymentsSimulated ? 'SIMULATION' : 'LIVE'} tone={isDemo || paymentsSimulated ? 'gold' : 'blue'} />
        </View>
        <View style={styles.paymentDivider} />
        <Pressable
          onPress={() =>
            showInfo(
              'How payments are verified',
              'In production the app never trusts client-side confirmation. Paystack sends a signed webhook and the UbuntuPay server verifies each reference with the Paystack API before releasing a message. Unique references, secure webhooks and full audit logs are required.',
            )
          }
          style={styles.paymentLink}
          accessibilityRole="button"
        >
          <Text style={styles.paymentLinkText}>How server-side verification works</Text>
          <Ionicons name="arrow-forward" size={13} color={colors.purple} />
        </Pressable>
        <Text style={styles.liveNote}>
          {isDemo
            ? 'Connect the UbuntuPay API and Paystack keys to switch to live mode. This demo stays in simulation.'
            : 'Payment mode is controlled by the server (PAYMENT_MODE). The app never marks a payment successful on its own.'}
        </Text>
      </Surface>

      <Text style={styles.sectionLabel}>NOTIFICATIONS</Text>
      <Surface style={styles.group} padded={false}>
        <SwitchRow icon="notifications-outline" title="Push notifications" body="Payment and delivery updates" value={prefs.pushNotifications} onChange={toggle('pushNotifications')} />
        <Divider />
        <SwitchRow icon="chatbubble-outline" title="SMS receipts" body="A confirmation text for each payment" value={prefs.smsReceipts} onChange={toggle('smsReceipts')} />
        <Divider />
        <SwitchRow icon="mail-outline" title="Email updates" body="Occasional product and collection news" value={prefs.emailUpdates} onChange={toggle('emailUpdates')} />
      </Surface>

      <Text style={styles.sectionLabel}>TRANSPARENCY</Text>
      <Surface style={styles.group} padded={false}>
        <SwitchRow icon="receipt-outline" title="Show fee breakdown early" body="See commission and processing before checkout" value={prefs.valueTransparency} onChange={toggle('valueTransparency')} />
        <Divider />
        <MenuRow
          icon="document-text-outline"
          title="Fee policy"
          hint="10% commission on gifts · 1.95% processing"
          onPress={() =>
            showInfo('Fee policy', 'UbuntuPay charges a 10% commission on the gift amount. Mobile money processing is 1.95% of the gift plus commission. The recipient receives the full gift. All fees are shown before payment.')
          }
        />
      </Surface>

      <Text style={styles.sectionLabel}>SECURITY & PRIVACY</Text>
      <Surface style={styles.group} padded={false}>
        <MenuRow
          icon="shield-checkmark-outline"
          title="Payment security"
          hint="Server-side verification · audit logged"
          onPress={() =>
            showInfo('Payment security', 'Payment confirmation is never taken from the client. Unique references, signed webhooks and server-side verification protect every transaction. Admin actions are role-gated and audited.')
          }
        />
        <Divider />
        <MenuRow
          icon="lock-closed-outline"
          title="Privacy & data protection"
          hint="Ghana data protection principles"
          onPress={() =>
            showInfo('Privacy & data protection', isDemo ? 'In this demo, account data stays on this device. In production, personal data is encrypted in transit and at rest, access is role-controlled, and data is retained only as long as needed to deliver messages and meet financial obligations.' : 'Personal data is encrypted in transit and at rest, access is role-controlled, and data is retained only as long as needed to deliver messages and meet financial obligations.')
          }
        />
      </Surface>

      {isDemo ? (
        <>
          <Text style={styles.sectionLabel}>DEMO DATA</Text>
          <Surface style={styles.group} padded={false}>
            <MenuRow icon="refresh-outline" title="Reset demo data" hint="Restore sample messages and transactions" onPress={reset} danger />
          </Surface>
        </>
      ) : null}

      <Text style={styles.sectionLabel}>ABOUT</Text>
      <Surface style={styles.group} padded={false}>
        <MenuRow icon="headset-outline" title="Customer support" hint="We reply 7 days a week" onPress={() => router.push('/support')} />
        <Divider />
        <MenuRow icon="person-outline" title="Personal details" hint={user?.email} onPress={() => router.push('/profile/edit')} />
        <Divider />
        <MenuRow icon="information-circle-outline" title="About UbuntuPay" onPress={() => showInfo('UbuntuPay', 'A premium way to send meaningful messages with Mobile Money gifts in Ghana.\n\nOwned and operated by MindsEYE Cr8tive Ltd, Accra.\n\nSend. Celebrate. Connect.')} />
      </Surface>

      <Pressable onPress={signOut} style={styles.signOut} accessibilityRole="button">
        <Ionicons name="log-out-outline" size={16} color={colors.danger} />
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>

      <View style={styles.footer}>
        <LogoMark size={26} />
        <Text style={styles.footerTitle}>UbuntuPay v1.0.0</Text>
        <Text style={styles.footerText}>© {new Date().getFullYear()} MindsEYE Cr8tive Ltd · Accra, Ghana</Text>
      </View>
    </Screen>
  );
}

function SwitchRow({
  icon,
  title,
  body,
  value,
  onChange,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  body: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={16} color={colors.purple} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowBody}>{body}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.line, true: colors.purple }}
        thumbColor={colors.white}
        ios_backgroundColor={colors.line}
      />
    </View>
  );
}

function MenuRow({ icon, title, hint, onPress, danger }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; hint?: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.canvas }]} accessibilityRole="button">
      <View style={[styles.rowIcon, danger && { backgroundColor: colors.dangerTint }]}>
        <Ionicons name={icon} size={16} color={danger ? colors.danger : colors.purple} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, danger && { color: colors.danger }]}>{title}</Text>
        {hint ? <Text style={styles.rowBody}>{hint}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={15} color={colors.mutedLight} />
    </Pressable>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  sectionLabel: { fontFamily: fonts.bold, fontSize: 8.5, letterSpacing: 1.5, color: colors.mutedLight, marginTop: 20, marginBottom: 7, marginLeft: 4 },
  paymentCard: { borderRadius: radii.xl, padding: 14 },
  paymentTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  paymentIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  paymentTitle: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.ink },
  paymentBody: { fontFamily: fonts.regular, fontSize: 9.5, lineHeight: 14, color: colors.muted, marginTop: 2 },
  paymentDivider: { height: 1, backgroundColor: colors.line, marginVertical: 11 },
  paymentLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  paymentLinkText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.purple },
  liveNote: { fontFamily: fonts.regular, fontSize: 8.5, lineHeight: 13, color: colors.mutedLight, textAlign: 'center', marginTop: 8 },
  group: { borderRadius: radii.xl, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, paddingVertical: 11 },
  rowIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.ink },
  rowBody: { fontFamily: fonts.regular, fontSize: 8.8, lineHeight: 13, color: colors.muted, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.line, marginLeft: 55 },
  signOut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 22, paddingVertical: 12, borderRadius: radii.md, borderWidth: 1, borderColor: 'rgba(200,55,74,0.2)', backgroundColor: colors.dangerTint },
  signOutText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.danger },
  footer: { alignItems: 'center', marginTop: 26 },
  footerTitle: { fontFamily: fonts.semibold, fontSize: 10, color: colors.inkSoft, marginTop: 6 },
  footerText: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight, marginTop: 2 },
});
