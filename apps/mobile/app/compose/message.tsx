import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PageHeader, Screen } from '@/components/Screen';
import { Button, InfoBanner, StepProgress } from '@/components/ui';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii } from '@/theme';

const STEPS = ['Words', 'Media', 'Recipient', 'Review'] as const;
const TOKENS = [
  { token: '{name}', label: 'First name' },
  { token: '{sender}', label: 'Your name' },
  { token: '{years}', label: 'Years' },
] as const;

export default function ComposeMessage() {
  const { custom } = useLocalSearchParams<{ custom?: string }>();
  const { draft, updateDraft, user } = useApp();
  const [error, setError] = useState<string | null>(null);

  const continueNext = () => {
    if (!draft.subject.trim()) {
      setError('Give your message a short subject.');
      return;
    }
    if (draft.body.trim().length < 20) {
      setError('Write at least a sentence or two so the message feels personal.');
      return;
    }
    setError(null);
    router.push('/compose/media');
  };

  return (
    <Screen>
      <PageHeader title="Compose" subtitle="Step 1 · Your words" onBack={() => (router.canGoBack() ? router.back() : router.replace('/templates'))} />

      <StepProgress current={1} labels={STEPS} />

      <Text style={styles.eyebrow}>{custom === '1' ? 'From scratch' : 'Personalise'}</Text>
      <Text style={styles.title}>{custom === '1' ? 'Say it in\nyour own words.' : 'Make these words\nyours.'}</Text>
      <Text style={styles.sub}>Keep it warm and specific. The smallest details are usually the ones remembered.</Text>

      {error ? <InfoBanner tone="danger" icon="alert-circle" title="Almost there" body={error} style={{ marginTop: 16 }} /> : null}

      <View style={styles.fieldGroup}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>SUBJECT</Text>
          <Text style={styles.count}>{draft.subject.length}/80</Text>
        </View>
        <TextInput
          value={draft.subject}
          onChangeText={(subject) => updateDraft({ subject })}
          placeholder="Happy birthday, Kojo"
          placeholderTextColor={colors.mutedLight}
          maxLength={80}
          style={styles.subjectInput}
          returnKeyType="next"
        />
        <Text style={styles.helper}>A short line that sets the mood.</Text>
      </View>

      <View style={styles.fieldGroup}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>MESSAGE</Text>
          <Text style={styles.count}>{draft.body.length}/1200</Text>
        </View>
        <TextInput
          value={draft.body}
          onChangeText={(body) => updateDraft({ body })}
          placeholder="Write from the heart…"
          placeholderTextColor={colors.mutedLight}
          maxLength={1200}
          multiline
          textAlignVertical="top"
          style={styles.bodyInput}
        />
        {draft.body.includes('[Recipient') ? (
          <View style={styles.tokenHint}>
            <Ionicons name="information-circle-outline" size={12} color={colors.warning} />
            <Text style={styles.tokenHintText}>We will replace [Recipient’s name] once you choose who this is for.</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.tokens}>
        <Text style={styles.tokensLabel}>INSERT PERSONAL TOUCH</Text>
        <View style={styles.tokenRow}>
          {TOKENS.map((item) => (
            <Pressable
              key={item.token}
              onPress={() => updateDraft({ body: `${draft.body}${draft.body.endsWith(' ') || !draft.body ? '' : ' '}${item.token}` })}
              style={styles.tokenChip}
              accessibilityRole="button"
            >
              <Ionicons name="add" size={12} color={colors.purple} />
              <Text style={styles.tokenChipText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.signature}>
        <View style={styles.signatureAvatar}>
          <Text style={styles.signatureInitial}>{user?.fullName?.[0]?.toUpperCase() ?? 'U'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.signatureLabel}>SIGNING OFF AS</Text>
          <Text style={styles.signatureName}>{user?.fullName ?? 'Your name'} · With warmth</Text>
        </View>
        <Ionicons name="checkmark-circle" size={17} color={colors.success} />
      </View>

      <Button title="Continue to media" iconRight="arrow-forward" onPress={continueNext} style={{ marginTop: 20 }} />
      <Pressable onPress={() => router.push('/compose/preview')} style={styles.skip} accessibilityRole="button">
        <Text style={styles.skipText}>Skip ahead to preview</Text>
      </Pressable>
      <Text style={styles.autosave}>Your draft is saved on this device automatically.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep },
  title: { fontFamily: fonts.display, fontSize: 31, lineHeight: 35, letterSpacing: -0.7, color: colors.ink, marginTop: 5 },
  sub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 7, maxWidth: 340 },
  fieldGroup: { marginTop: 20 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  label: { fontFamily: fonts.semibold, fontSize: 10.5, letterSpacing: 1.1, color: colors.inkSoft },
  count: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.mutedLight },
  subjectInput: { height: 54, borderRadius: radii.md, borderWidth: 1.2, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14, fontFamily: fonts.medium, fontSize: 14.5, color: colors.ink },
  helper: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.mutedLight, marginTop: 6 },
  bodyInput: { minHeight: 200, borderRadius: radii.lg, borderWidth: 1.2, borderColor: colors.line, backgroundColor: colors.surface, padding: 14, fontFamily: fonts.regular, fontSize: 14, lineHeight: 23, color: colors.ink },
  tokenHint: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginTop: 7, paddingHorizontal: 3 },
  tokenHintText: { flex: 1, fontFamily: fonts.regular, fontSize: 9.5, lineHeight: 14, color: colors.warning },
  tokens: { marginTop: 16 },
  tokensLabel: { fontFamily: fonts.semibold, fontSize: 8.5, letterSpacing: 1.2, color: colors.mutedLight, marginBottom: 7 },
  tokenRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  tokenChip: { flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 6 },
  tokenChipText: { fontFamily: fonts.medium, fontSize: 9.5, color: colors.purple },
  signature: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18, backgroundColor: colors.purpleTint, borderRadius: radii.lg, padding: 11 },
  signatureAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  signatureInitial: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  signatureLabel: { fontFamily: fonts.semibold, fontSize: 7, letterSpacing: 1.1, color: colors.muted },
  signatureName: { fontFamily: fonts.semibold, fontSize: 11, color: colors.ink, marginTop: 2 },
  skip: { alignItems: 'center', paddingVertical: 13 },
  skipText: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.purple },
  autosave: { fontFamily: fonts.regular, fontSize: 9, color: colors.mutedLight, textAlign: 'center' },
});
