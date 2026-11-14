import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { LogoMark } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { Button, Surface } from '@/components/ui';
import { colors, fonts, radii } from '@/theme';

export default function NotFound() {
  return (
    <Screen variant="purple">
      <View style={styles.root}>
        <LogoMark size={54} />
        <Text style={styles.code}>404</Text>
        <Text style={styles.title}>This page slipped away.</Text>
        <Text style={styles.body}>Like a message without a recipient, this screen isn’t where it should be. Let’s get you back to something meaningful.</Text>
        <Surface style={styles.card} padded={false}>
          <View style={styles.row}>
            <Ionicons name="home-outline" size={16} color={colors.purple} />
            <Text style={styles.rowText}>Home dashboard and recent activity</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Ionicons name="mail-open-outline" size={16} color={colors.purple} />
            <Text style={styles.rowText}>Your messages and delivery tracking</Text>
          </View>
        </Surface>
        <Button title="Back to home" icon="arrow-back" variant="primary" onPress={() => router.replace('/(tabs)')} fullWidth style={{ marginTop: 18 }} />
        <Text style={styles.footer}>UbuntuPay · Send. Celebrate. Connect.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  code: { fontFamily: fonts.display, fontSize: 72, letterSpacing: -2, color: colors.gold, marginTop: 18 },
  title: { fontFamily: fonts.display, fontSize: 26, letterSpacing: -0.4, color: colors.white, marginTop: 2, textAlign: 'center' },
  body: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 18, color: 'rgba(255,255,255,0.66)', textAlign: 'center', maxWidth: 330, marginTop: 9 },
  card: { width: '100%', maxWidth: 380, borderRadius: radii.xl, marginTop: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 13 },
  rowText: { fontFamily: fonts.medium, fontSize: 10, color: colors.inkSoft },
  divider: { height: 1, backgroundColor: colors.line, marginLeft: 38 },
  footer: { fontFamily: fonts.regular, fontSize: 8.5, letterSpacing: 1, color: 'rgba(255,255,255,0.4)', marginTop: 22 },
});
