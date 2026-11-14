import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PageHeader, Screen } from '@/components/Screen';
import { Badge, EmptyState } from '@/components/ui';
import { timeAgo } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';
import type { Notification } from '@/types';

const TYPE_META: Record<Notification['type'], { icon: React.ComponentProps<typeof Ionicons>['name']; color: string; tint: string; label: string }> = {
  payment: { icon: 'card-outline', color: colors.purple, tint: colors.purpleTint, label: 'Payment' },
  delivery: { icon: 'paper-plane-outline', color: colors.success, tint: colors.successTint, label: 'Delivery' },
  system: { icon: 'information-circle-outline', color: colors.blue, tint: colors.infoTint, label: 'System' },
  promo: { icon: 'sparkles-outline', color: colors.goldDeep, tint: colors.goldTint, label: 'Offer' },
};

export default function Notifications() {
  const { data, unreadCount, markNotificationRead, markAllNotificationsRead } = useApp();

  const sorted = useMemo(() => [...data.notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.notifications]);
  const todayKey = new Date().toDateString();
  const today = sorted.filter((item) => new Date(item.createdAt).toDateString() === todayKey);
  const earlier = sorted.filter((item) => new Date(item.createdAt).toDateString() !== todayKey);

  const open = (notification: Notification) => {
    void markNotificationRead(notification.id);
    if (notification.messageId) router.push(`/message/${notification.messageId}`);
  };

  return (
    <Screen>
      <PageHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
        right={
          unreadCount > 0 ? (
            <Pressable onPress={() => void markAllNotificationsRead()} hitSlop={8} accessibilityRole="button">
              <Text style={styles.markAll}>Mark all read</Text>
            </Pressable>
          ) : undefined
        }
      />

      {unreadCount > 0 ? (
        <View style={styles.unreadStrip}>
          <View style={styles.unreadDot} />
          <Text style={styles.unreadText}>{unreadCount} new update{unreadCount === 1 ? '' : 's'} about your messages and payments.</Text>
        </View>
      ) : null}

      {today.length > 0 ? (
        <View style={styles.group}>
          <Text style={styles.groupLabel}>TODAY</Text>
          {today.map((notification) => <NotificationRow key={notification.id} notification={notification} onPress={() => open(notification)} />)}
        </View>
      ) : null}

      {earlier.length > 0 ? (
        <View style={styles.group}>
          <Text style={styles.groupLabel}>EARLIER</Text>
          {earlier.map((notification) => <NotificationRow key={notification.id} notification={notification} onPress={() => open(notification)} />)}
        </View>
      ) : null}

      {sorted.length === 0 ? (
        <EmptyState
          icon="notifications-off-outline"
          title="Nothing new"
          body="Payment confirmations and delivery updates will appear here as they happen."
          actionLabel="Back home"
          onAction={() => router.replace('/(tabs)')}
        />
      ) : null}

      <View style={styles.preferenceRow}>
        <Ionicons name="options-outline" size={13} color={colors.purple} />
        <Text style={styles.preferenceText}>Choose how you hear from us in Preferences.</Text>
        <Pressable onPress={() => router.push('/settings')} hitSlop={8} accessibilityRole="button">
          <Text style={styles.preferenceLink}>Open</Text>
        </Pressable>
      </View>

      <Text style={styles.footer}>Delivery notifications are only issued after a recorded provider confirmation.</Text>
    </Screen>
  );
}

function NotificationRow({ notification, onPress }: { notification: Notification; onPress: () => void }) {
  const meta = TYPE_META[notification.type];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, !notification.read && styles.rowUnread, pressed && { opacity: 0.88 }]} accessibilityRole="button">
      <View style={[styles.icon, { backgroundColor: meta.tint }]}>
        <Ionicons name={meta.icon} size={18} color={meta.color} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.rowTop}>
          <Text style={[styles.title, !notification.read && styles.titleUnread]} numberOfLines={1}>{notification.title}</Text>
          <Text style={styles.time}>{timeAgo(notification.createdAt)}</Text>
        </View>
        <Text style={styles.body} numberOfLines={2}>{notification.body}</Text>
        <View style={styles.rowBottom}>
          <Badge label={meta.label} tone={notification.type === 'delivery' ? 'green' : notification.type === 'payment' ? 'purple' : notification.type === 'promo' ? 'gold' : 'blue'} />
          {notification.messageId ? <Text style={styles.link}>View message</Text> : null}
        </View>
      </View>
      {!notification.read ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  markAll: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.purple },
  unreadStrip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.purpleTint, borderRadius: radii.md, paddingHorizontal: 11, paddingVertical: 9, marginBottom: 14 },
  unreadDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.purple },
  unreadText: { flex: 1, fontFamily: fonts.medium, fontSize: 9.5, color: colors.purple },
  group: { marginBottom: 16, gap: 8 },
  groupLabel: { fontFamily: fonts.bold, fontSize: 8.5, letterSpacing: 1.4, color: colors.mutedLight, marginBottom: 2, marginLeft: 3 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, padding: 12 },
  rowUnread: { borderColor: 'rgba(75,12,145,0.18)', backgroundColor: '#FDFCFF' },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: 11.5, color: colors.inkSoft },
  titleUnread: { fontFamily: fonts.bold, color: colors.ink },
  time: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight },
  body: { fontFamily: fonts.regular, fontSize: 10, lineHeight: 15, color: colors.muted, marginTop: 3 },
  rowBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  link: { fontFamily: fonts.bold, fontSize: 8.5, color: colors.purple },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.gold, marginTop: 4 },
  preferenceRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, justifyContent: 'center' },
  preferenceText: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted },
  preferenceLink: { fontFamily: fonts.bold, fontSize: 9, color: colors.purple },
  footer: { fontFamily: fonts.regular, fontSize: 8.5, color: colors.mutedLight, textAlign: 'center', marginTop: 16 },
});
