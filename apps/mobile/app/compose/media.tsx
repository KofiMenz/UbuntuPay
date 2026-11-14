import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { PageHeader, Screen } from '@/components/Screen';
import { Button, InfoBanner, StepProgress } from '@/components/ui';
import { errorMessage, makeId } from '@/lib/format';
import { useApp } from '@/store/AppProvider';
import { colors, fonts, radii, shadows } from '@/theme';
import type { MediaAttachment } from '@/types';

const STEPS = ['Words', 'Media', 'Recipient', 'Review'] as const;

export default function ComposeMedia() {
  const { draft, updateDraft } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<'image' | 'video' | null>(null);

  const image = draft.media.find((item) => item.type === 'image');
  const video = draft.media.find((item) => item.type === 'video');

  const pick = async (kind: 'image' | 'video') => {
    setError(null);
    setBusy(kind);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Allow photo library access in your device settings to attach a memory.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: kind === 'image' ? ['images'] : ['videos'],
        allowsEditing: kind === 'image',
        quality: kind === 'image' ? 0.85 : 0.7,
        videoMaxDuration: 30,
        exif: false,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const attachment: MediaAttachment = {
        id: makeId('med'),
        uri: asset.uri,
        type: kind,
        width: asset.width,
        height: asset.height,
        durationMs: asset.duration ?? undefined,
        fileName: asset.fileName ?? undefined,
      };
      if (kind === 'video') {
        try {
          const thumb = await VideoThumbnails.getThumbnailAsync(asset.uri, { time: 500, quality: 0.6 });
          setThumbs((current) => ({ ...current, [attachment.id]: thumb.uri }));
        } catch {
          // thumbnail is decorative; the video itself is still usable
        }
      }
      updateDraft({ media: [...draft.media.filter((item) => item.type !== kind), attachment] });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const remove = (id: string) => {
    updateDraft({ media: draft.media.filter((item) => item.id !== id) });
  };

  return (
    <Screen>
      <PageHeader title="Add a memory" subtitle="Step 2 · Photo & video" onBack={() => router.back()} />
      <StepProgress current={2} labels={STEPS} />

      <Text style={styles.eyebrow}>Optional, but memorable</Text>
      <Text style={styles.title}>Let them see{'\n'}the moment.</Text>
      <Text style={styles.sub}>Attach one photo or a short video up to 30 seconds. It appears above your message in the delivery.</Text>

      {error ? <InfoBanner tone="danger" icon="alert-circle" title="Attachment problem" body={error} style={{ marginTop: 16 }} /> : null}

      <View style={styles.addRow}>
        <Pressable
          onPress={() => pick('image')}
          disabled={Boolean(image) || busy !== null}
          style={({ pressed }) => [styles.addCard, image && styles.addCardFilled, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Add a photo"
        >
          <View style={[styles.addIcon, { backgroundColor: colors.purpleTint }]}>
            <Ionicons name="image-outline" size={20} color={colors.purple} />
          </View>
          <Text style={styles.addTitle}>{image ? 'Photo attached' : busy === 'image' ? 'Opening library…' : 'Add a photo'}</Text>
          <Text style={styles.addBody}>{image ? 'Tap to replace below' : 'JPG or PNG'}</Text>
          {image ? <Ionicons name="checkmark-circle" size={16} color={colors.success} style={styles.addCheck} /> : null}
        </Pressable>
        <Pressable
          onPress={() => pick('video')}
          disabled={Boolean(video) || busy !== null}
          style={({ pressed }) => [styles.addCard, video && styles.addCardFilled, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel="Add a short video"
        >
          <View style={[styles.addIcon, { backgroundColor: colors.goldTint }]}>
            <Ionicons name="videocam-outline" size={20} color={colors.goldDeep} />
          </View>
          <Text style={styles.addTitle}>{video ? 'Video attached' : busy === 'video' ? 'Opening library…' : 'Add a video'}</Text>
          <Text style={styles.addBody}>{video ? 'Tap to play below' : 'Up to 30 seconds'}</Text>
          {video ? <Ionicons name="checkmark-circle" size={16} color={colors.success} style={styles.addCheck} /> : null}
        </Pressable>
      </View>

      {draft.media.length > 0 ? (
        <View style={styles.attached}>
          <Text style={styles.attachedLabel}>ATTACHED TO THIS MESSAGE</Text>
          <View style={styles.mediaGrid}>
            {draft.media.map((item) => {
              const thumb = item.type === 'video' ? thumbs[item.id] : item.uri;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => (item.type === 'video' ? setPlaying(item.uri) : undefined)}
                  style={styles.mediaCard}
                  accessibilityRole="button"
                  accessibilityLabel={item.type === 'video' ? 'Play attached video' : 'Attached photo'}
                >
                  {thumb ? (
                    <Image source={{ uri: thumb }} style={styles.mediaImage} contentFit="cover" />
                  ) : (
                    <View style={[styles.mediaImage, styles.mediaPlaceholder]}>
                      <Ionicons name="videocam" size={26} color={colors.white} />
                    </View>
                  )}
                  <View style={styles.mediaOverlay}>
                    <View style={styles.mediaType}>
                      <Ionicons name={item.type === 'video' ? 'play' : 'image'} size={10} color={colors.white} />
                      <Text style={styles.mediaTypeText}>{item.type === 'video' ? 'VIDEO' : 'PHOTO'}</Text>
                    </View>
                    {item.type === 'video' && item.durationMs ? (
                      <Text style={styles.mediaDuration}>{Math.round(item.durationMs / 1000)}s</Text>
                    ) : null}
                  </View>
                  <Pressable onPress={() => remove(item.id)} style={styles.remove} hitSlop={8} accessibilityLabel="Remove attachment">
                    <Ionicons name="close" size={13} color={colors.ink} />
                  </Pressable>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.mediaHint}>Photos and videos are delivered as a private link alongside your message.</Text>
        </View>
      ) : (
        <View style={styles.emptyMedia}>
          <View style={styles.emptyIcon}>
            <Ionicons name="images-outline" size={24} color={colors.mutedLight} />
          </View>
          <Text style={styles.emptyTitle}>No memory attached yet</Text>
          <Text style={styles.emptyBody}>This step is optional. Words alone are already enough.</Text>
        </View>
      )}

      <InfoBanner
        tone="blue"
        icon="shield-checkmark-outline"
        title="Kept private"
        body="Media is stored securely and shared only with your recipient through the delivery link."
        style={{ marginTop: 18 }}
      />

      <Button title={draft.media.length > 0 ? 'Continue to recipient' : 'Continue without media'} iconRight="arrow-forward" onPress={() => router.push('/compose/recipient')} style={{ marginTop: 20 }} />
      <Pressable onPress={() => router.back()} style={styles.backLink} accessibilityRole="button">
        <Text style={styles.backText}>Back to my words</Text>
      </Pressable>

      <VideoModal uri={playing} onClose={() => setPlaying(null)} />
    </Screen>
  );
}

function VideoModal({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  const player = useVideoPlayer(uri ?? null, (instance) => {
    instance.loop = false;
    instance.play();
  });

  return (
    <Modal visible={Boolean(uri)} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Attached video</Text>
          <Pressable onPress={onClose} style={styles.modalClose} accessibilityLabel="Close video">
            <Ionicons name="close" size={20} color={colors.white} />
          </Pressable>
        </View>
        {uri ? <VideoView player={player} style={styles.video} contentFit="contain" nativeControls /> : null}
        <Text style={styles.modalHint}>Preview only · the video is not uploaded in this demo.</Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.goldDeep },
  title: { fontFamily: fonts.display, fontSize: 31, lineHeight: 35, letterSpacing: -0.7, color: colors.ink, marginTop: 5 },
  sub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 7, maxWidth: 340 },
  addRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  addCard: { flex: 1, borderRadius: radii.lg, borderWidth: 1.4, borderStyle: 'dashed', borderColor: 'rgba(75,12,145,0.24)', backgroundColor: colors.surface, padding: 14, minHeight: 132 },
  addCardFilled: { borderStyle: 'solid', borderColor: 'rgba(23,138,91,0.28)', backgroundColor: '#F7FCFA' },
  addIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  addTitle: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  addBody: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.muted, marginTop: 3 },
  addCheck: { position: 'absolute', top: 12, right: 12 },
  attached: { marginTop: 22 },
  attachedLabel: { fontFamily: fonts.semibold, fontSize: 8.5, letterSpacing: 1.2, color: colors.mutedLight, marginBottom: 9 },
  mediaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  mediaCard: { width: '48.5%', flexGrow: 1, height: 170, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: colors.purpleDeep, ...shadows.card },
  mediaImage: { width: '100%', height: '100%' },
  mediaPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  mediaOverlay: { position: 'absolute', left: 9, bottom: 9, right: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mediaType: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(10,3,22,0.6)', borderRadius: radii.pill, paddingHorizontal: 7, paddingVertical: 4 },
  mediaTypeText: { fontFamily: fonts.bold, fontSize: 6.8, letterSpacing: 0.9, color: colors.white },
  mediaDuration: { fontFamily: fonts.semibold, fontSize: 8, color: colors.white, backgroundColor: 'rgba(10,3,22,0.6)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: radii.pill },
  remove: { position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  mediaHint: { fontFamily: fonts.regular, fontSize: 9, lineHeight: 13, color: colors.mutedLight, marginTop: 8 },
  emptyMedia: { alignItems: 'center', marginTop: 20, backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.line, paddingVertical: 26 },
  emptyIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: 9 },
  emptyTitle: { fontFamily: fonts.semibold, fontSize: 12, color: colors.inkSoft },
  emptyBody: { fontFamily: fonts.regular, fontSize: 9.5, color: colors.muted, marginTop: 3 },
  backLink: { alignItems: 'center', paddingVertical: 13 },
  backText: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.purple },
  modalRoot: { flex: 1, backgroundColor: 'rgba(10,3,22,0.94)', paddingTop: 60, paddingHorizontal: 16, paddingBottom: 34 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  modalTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  modalClose: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  video: { flex: 1, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: '#000' },
  modalHint: { fontFamily: fonts.regular, fontSize: 10, color: 'rgba(255,255,255,0.45)', textAlign: 'center', marginTop: 14 },
});
