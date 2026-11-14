import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LogoMark } from '@/components/Logo';
import { IconButton, Screen } from '@/components/Screen';
import { Avatar, Badge, Divider, Surface } from '@/components/ui';
import { showConfirm, showInfo } from '@/lib/dialogs';
import { formatGHSShort, formatPhone } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, gradients, radii, shadows } from '@/theme';

export default function Profile() {
  const { user, data, isDemo, prefs, unreadCount, logout } = useApp();
  if (!user) return null;

  const delivered = data.messages.filter((message) => message.status === 'DELIVERED').length;
  const gifted = data.messages
    .filter((message) => ['PAYMENT_CONFIRMED', 'PROCESSING', 'SENT', 'DELIVERED'].includes(message.status))
    .reduce((sum, message) => sum + message.giftAmountPesewas, 0);
  const memberSince = new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

  const confirmLogout = () =>
    showConfirm({
      title: 'Sign out?',
      message: isDemo ? 'Your demo messages stay safely stored on this device.' : 'You will need to sign in again to send messages.',
      confirmLabel: 'Sign out',
      cancelLabel: 'Stay signed in',
      destructive: true,
      onConfirm: async () => {
        await logout();
        router.replace('/auth/welcome');
      },
    });

  return (
    <Screen tab>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.eyebrow}>Your account</Text>
          <Text style={styles.title}>Profile</Text>
        </View>
        <IconButton icon="settings-outline" onPress={() => router.push('/settings')} accessibilityLabel="Settings" />
      </View>

      <LinearGradient colors={gradients.purpleLift} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" style={styles.heroGlow} />
        <View pointerEvents="none" style={styles.heroRing} />
        <View style={styles.identity}>
          <View style={styles.avatarRing}>
            <Avatar name={user.fullName} size={66} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>{user.fullName}</Text>
            <Text style={styles.email} numberOfLines={1}>{user.email}</Text>
            <View style={styles.badgeRow}>
              <View style={styles.verified}>
                <Ionicons name={user.verified ? 'checkmark-circle' : 'time-outline'} size={11} color={user.verified ? colors.gold : 'rgba(255,255,255,0.7)'} />
                <Text style={styles.verifiedText}>{user.verified ? 'Verified sender' : 'Verification pending'}</Text>
              </View>
              {isDemo ? <View style={styles.demoBadge}><Text style={styles.demoBadgeText}>DEMO</Text></View> : null}
            </View>
          </View>
        </View>
        <Pressable onPress={() => router.push('/profile/edit')} style={styles.editButton} accessibilityRole="button">
          <Ionicons name="create-outline" size={14} color={colors.white} />
          <Text style={styles.editText}>Edit profile</Text>
        </Pressable>
      </LinearGradient>

      <Surface style={styles.statsCard} padded={false}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{data.messages.length}</Text>
          <Text style={styles.statLabel}>MESSAGES</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{delivered}</Text>
          <Text style={styles.statLabel}>DELIVERED</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{formatGHSShort(gifted)}</Text>
          <Text style={styles.statLabel}>GIFTED</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={[styles.statValue, { fontSize: 12.5, marginTop: 3 }]}>{memberSince}</Text>
          <Text style={styles.statLabel}>MEMBER</Text>
        </View>
      </Surface>

      <View style={styles.phoneRow}>
        <Ionicons name="call-outline" size={13} color={colors.purple} />
        <Text style={styles.phoneText}>{formatPhone(user.phone)}</Text>
        <View style={styles.phoneDot} />
        <Text style={styles.phoneText}>{prefs.smsReceipts ? 'SMS receipts on' : 'SMS receipts off'}</Text>
      </View>

      <Group title="Account">
        <MenuRow icon="person-outline" label="Personal details" hint="Name, email and phone" onPress={() => router.push('/profile/edit')} />
        <Divider />
        <MenuRow icon="people-outline" label="Recipients" hint={`${data.recipients.length} saved`} onPress={() => router.push('/recipients')} />
        <Divider />
        <MenuRow icon="options-outline" label="Preferences" hint="Notifications & transparency" onPress={() => router.push('/settings')} />
      </Group>

      <Group title="Activity">
        <MenuRow icon="receipt-outline" label="Transaction history" hint={`${data.transactions.length} records`} onPress={() => router.push('/transactions')} />
        <Divider />
        <MenuRow icon="notifications-outline" label="Notifications" hint={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'} onPress={() => router.push('/notifications')} badge={unreadCount} />
        <Divider />
        <MenuRow icon="mail-outline" label="My messages" hint="Drafts & deliveries" onPress={() => router.push('/(tabs)/messages')} />
      </Group>

      <Group title="Support & legal">
        <MenuRow icon="headset-outline" label="Customer support" hint="Chat with our Accra team" onPress={() => router.push('/support')} />
        <Divider />
        <MenuRow
          icon="shield-checkmark-outline"
          label="Privacy & security"
          onPress={() =>
            showInfo(
              'Privacy & security',
              isDemo
                ? 'Demo data is stored only on this device. In production, data is encrypted in transit and at rest, payments are verified server-side, and access is role-controlled.'
                : 'Your account data is protected in transit and at rest, payments are verified server-side, and access is role-controlled and audit logged.',
            )
          }
        />
        <Divider />
        <MenuRow
          icon="document-text-outline"
          label="Terms of Service"
          onPress={() => showInfo('Terms of Service', 'UbuntuPay is operated by MindsEYE Cr8tive Ltd, Accra, Ghana. Simulated payments and deliveries are always labelled.')}
        />
      </Group>

      <Pressable onPress={confirmLogout} style={styles.signOut} accessibilityRole="button">
        <Ionicons name="log-out-outline" size={17} color={colors.danger} />
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>

      <View style={styles.footer}>
        <LogoMark size={28} />
        <Text style={styles.footerTitle}>UbuntuPay · v1.0.0</Text>
        <Text style={styles.footerText}>A MindsEYE Cr8tive company · Accra, Ghana</Text>
        <Text style={styles.footerSmall}>Send. Celebrate. Connect.</Text>
        {prefs.liveApi ? <Badge label="Live API mode" tone="blue" style={{ marginTop: 8 }} /> : null}
      </View>
    </Screen>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title.toUpperCase()}</Text>
      <Surface style={styles.groupCard} padded={false}>
        {children}
      </Surface>
    </View>
  );
}

function MenuRow({
  icon,
  label,
  hint,
  onPress,
  badge,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  hint?: string;
  onPress: () => void;
  badge?: number;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.canvas }]} accessibilityRole="button">
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={17} color={colors.purple} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      {badge && badge > 0 ? (
        <View style={styles.rowBadge}>
          <Text style={styles.rowBadgeText}>{badge}</Text>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={15} color={colors.mutedLight} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4, marginBottom: 16 },
  eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep },
  title: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 34, letterSpacing: -0.8, color: colors.ink, marginTop: 3 },
  hero: { borderRadius: radii.xxl, padding: 18, overflow: 'hidden', ...shadows.lifted },
  heroGlow: { position: 'absolute', right: -60, top: -70, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(246,185,0,0.13)' },
  heroRing: { position: 'absolute', right: -20, bottom: -80, width: 180, height: 180, borderRadius: 90, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarRing: { padding: 3, borderRadius: 40, borderWidth: 1.5, borderColor: 'rgba(246,185,0,0.55)' },
  name: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 23, letterSpacing: -0.4, color: colors.white },
  email: { fontFamily: 'Inter_400Regular', fontSize: 10.5, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 7 },
  verified: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: radii.pill },
  verifiedText: { fontFamily: 'Inter_600SemiBold', fontSize: 8, color: 'rgba(255,255,255,0.82)' },
  demoBadge: { backgroundColor: colors.gold, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radii.pill },
  demoBadgeText: { fontFamily: 'Inter_800ExtraBold', fontSize: 7, letterSpacing: 0.8, color: colors.ink },
  editButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 15, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)', paddingTop: 12 },
  editText: { fontFamily: 'Inter_600SemiBold', fontSize: 10.5, color: 'rgba(255,255,255,0.8)' },
  statsCard: { flexDirection: 'row', alignItems: 'center', borderRadius: radii.xl, marginTop: -14, marginHorizontal: 10, paddingVertical: 13, ...shadows.card },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: 'Inter_800ExtraBold', fontSize: 16, color: colors.ink, letterSpacing: -0.3 },
  statLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 6.5, letterSpacing: 1, color: colors.mutedLight, marginTop: 3 },
  statDivider: { width: 1, height: 24, backgroundColor: colors.line },
  phoneRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 },
  phoneText: { fontFamily: 'Inter_500Medium', fontSize: 10, color: colors.muted },
  phoneDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.mutedLight, marginHorizontal: 2 },
  group: { marginTop: 24 },
  groupTitle: { fontFamily: 'Inter_700Bold', fontSize: 8.5, letterSpacing: 1.5, color: colors.mutedLight, marginBottom: 8, marginLeft: 4 },
  groupCard: { borderRadius: radii.xl, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14, paddingVertical: 12.5 },
  rowIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.purpleTint, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12.5, color: colors.ink },
  rowHint: { fontFamily: 'Inter_400Regular', fontSize: 9.5, color: colors.muted, marginTop: 1 },
  rowBadge: { minWidth: 19, height: 19, borderRadius: 10, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, marginRight: 2 },
  rowBadgeText: { fontFamily: 'Inter_800ExtraBold', fontSize: 8.5, color: colors.ink },
  signOut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 24, paddingVertical: 13, borderRadius: radii.md, borderWidth: 1, borderColor: 'rgba(200,55,74,0.2)', backgroundColor: colors.dangerTint },
  signOutText: { fontFamily: 'Inter_700Bold', fontSize: 12, color: colors.danger },
  footer: { alignItems: 'center', marginTop: 30 },
  footerTitle: { fontFamily: 'Inter_700Bold', fontSize: 11, color: colors.inkSoft, marginTop: 8 },
  footerText: { fontFamily: 'Inter_400Regular', fontSize: 9, color: colors.muted, marginTop: 3 },
  footerSmall: { fontFamily: 'Inter_600SemiBold', fontSize: 8, letterSpacing: 1, color: colors.goldDeep, marginTop: 4, textTransform: 'uppercase' },
});
