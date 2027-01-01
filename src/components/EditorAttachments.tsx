import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Alert, AppState, Image, Platform, SectionList, View } from 'react-native';
import type { SectionListRenderItemInfo, StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { AnimatedBars } from './AnimatedBars';
import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { PressableScale } from './PressableScale';
import { ProgressFill } from './ProgressFill';
import { useEntrance } from './entrance';
import { useLanguage } from '../i18n/LanguageContext';
import { ui } from '../theme/ui';
import { useAppColors } from '../theme/useAppColors';
import type { NoteAudioDraft, NoteFileDraft } from '../types/models';
import { getFileIcon, isImageFile } from '../utils/fileFormat';

export type AudioGroup = {
  groupId: string;
  displayName: string;
  segments: NoteAudioDraft[];
};

export type AudioAttachmentHandle = {
  stopPlayback: () => Promise<void>;
  toggleGroupPlayback: (groupId: string) => Promise<void>;
};

type EditorAttachmentsProps = {
  audioGroups: AudioGroup[];
  files: NoteFileDraft[];
  recordingActive: boolean;
  recordingGroupId: string | null;
  recordingPaused: boolean;
  onOpenGroupActions: (groupId: string) => void;
  onOpenFile: (file: NoteFileDraft) => void;
  onOpenFileActions: (file: NoteFileDraft) => void;
  selectionActive: boolean;
  selectedAttachmentKeys: ReadonlySet<string>;
  onToggleAudioSelection: (groupId: string) => void;
  onToggleFileSelection: (file: NoteFileDraft) => void;
  header: ReactElement;
  footer: ReactElement;
  contentContainerStyle: StyleProp<ViewStyle>;
};

type PlaybackQueue = {
  groupId: string;
  segments: NoteAudioDraft[];
  nextIndex: number;
  startedAtMillis: number;
};

type AudioGroupRowProps = {
  group: AudioGroup;
  isCurrent: boolean;
  progress: number;
  playbackPositionMillis: number;
  playbackDurationMillis: number;
  recordingActive: boolean;
  recordingGroupId: string | null;
  recordingPaused: boolean;
  recordingSeconds: number;
  index: number;
  onTogglePlayback: (groupId: string, segments: NoteAudioDraft[]) => void | Promise<void>;
  onOpenActions: (groupId: string) => void;
  selectionActive: boolean;
  selected: boolean;
  onToggleSelection: (groupId: string) => void;
};

type FileRowProps = {
  file: NoteFileDraft;
  index: number;
  onOpen: (file: NoteFileDraft) => void;
  onOpenActions: (file: NoteFileDraft) => void;
  selectionActive: boolean;
  selected: boolean;
  onToggleSelection: (file: NoteFileDraft) => void;
};

type AudioRow = {
  kind: 'audio';
  group: AudioGroup;
};

type FileRow = {
  kind: 'file';
  file: NoteFileDraft;
};

type AttachmentRow = AudioRow | FileRow;

type AttachmentSection = {
  key: 'audio' | 'files';
  title: string;
  data: AttachmentRow[];
};

const formatDuration = (seconds: number) => {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, '0');
  const remainingSeconds = (safeSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
};

const formatDurationMillis = (millis: number) => formatDuration(Math.floor(Math.max(0, millis) / 1000));

export const audioSelectionKey = (groupId: string) => `audio:${groupId}`;
export const fileSelectionKey = (file: NoteFileDraft) => `file:${file.portableId ?? file.uri}`;

const useRecordingSeconds = (recordingActive: boolean, recordingPaused: boolean) => {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!recordingActive || recordingPaused) {
      return;
    }

    const timer = setInterval(() => {
      setSeconds((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [recordingActive, recordingPaused]);

  useEffect(() => {
    if (!recordingActive) {
      setSeconds(0);
    }
  }, [recordingActive]);

  return seconds;
};

const AttachmentSeparator = () => <View style={{ height: ui.space.sm }} />;

const AudioGroupRow = ({
  group,
  isCurrent,
  progress,
  playbackPositionMillis,
  playbackDurationMillis,
  recordingActive,
  recordingGroupId,
  recordingPaused,
  recordingSeconds,
  index,
  onTogglePlayback,
  onOpenActions,
  selectionActive,
  selected,
  onToggleSelection,
}: AudioGroupRowProps) => {
  const { colors } = useAppColors();
  const { t } = useLanguage();
  const entrance = useEntrance();
  const isAppendRecording = recordingActive && recordingGroupId === group.groupId;

  return (
    <Animated.View
      entering={entrance(index)}
      style={{
        backgroundColor: colors.surface,
        borderRadius: ui.radius.lg,
        padding: ui.space.lg,
        gap: ui.space.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: ui.space.md }}>
        <PressableScale
          onPress={() => {
            if (selectionActive) {
              onToggleSelection(group.groupId);
              return;
            }
            void onTogglePlayback(group.groupId, group.segments);
          }}
          onLongPress={() => {
            onToggleSelection(group.groupId);
          }}
          accessibilityRole="button"
          accessibilityLabel={selectionActive
            ? t('editor.selectAttachments')
            : isCurrent ? t('editor.audioStop') : t('editor.audioPlay')}
          accessibilityState={{ selected }}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialCommunityIcons
            name={selectionActive ? (selected ? 'checkbox-marked' : 'checkbox-blank-outline') : isCurrent ? 'stop' : 'play'}
            size={22}
            color={colors.onPrimary}
          />
        </PressableScale>

        <PressableScale
          onPress={() => {
            if (selectionActive) {
              onToggleSelection(group.groupId);
            }
          }}
          onLongPress={() => {
            onToggleSelection(group.groupId);
          }}
          accessibilityRole="button"
          accessibilityLabel={group.displayName}
          accessibilityHint={t('editor.selectAttachmentsHint')}
          accessibilityState={{ selected }}
          style={{ flex: 1 }}
        >
          <AppText variant="headline" numberOfLines={1}>
            {group.displayName}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {isCurrent && playbackDurationMillis > 0
              ? t('editor.playingTimer', {
                  elapsed: formatDurationMillis(playbackPositionMillis),
                  total: formatDurationMillis(playbackDurationMillis),
                })
              : t('editor.audioSegments', { count: group.segments.length })}
          </AppText>
        </PressableScale>

        {isCurrent ? <AnimatedBars playing color={colors.primary} /> : null}

        {!selectionActive ? (
          <IconButton
            icon="dots-vertical"
            onPress={() => onOpenActions(group.groupId)}
            accessibilityLabel={t('editor.audioDetails')}
          />
        ) : null}
      </View>

      {isCurrent ? (
        <ProgressFill
          progress={progress}
          trackColor={colors.surfaceVariant}
          fillColor={colors.primary}
        />
      ) : null}

      {isAppendRecording && recordingPaused ? (
        <View
          style={{
            alignSelf: 'flex-start',
            paddingHorizontal: ui.space.sm,
            paddingVertical: 3,
            borderRadius: ui.radius.pill,
            backgroundColor: colors.surfaceVariant,
          }}
        >
          <AppText variant="caption" color={colors.textSecondary}>
            {t('editor.pausedBadge')}
          </AppText>
        </View>
      ) : null}

      {isAppendRecording ? (
        <AppText variant="caption" color={colors.error}>
          {recordingPaused
            ? t('editor.appendingPaused', { time: formatDuration(recordingSeconds) })
            : t('editor.appending', { time: formatDuration(recordingSeconds) })}
        </AppText>
      ) : null}
    </Animated.View>
  );
};

const MemoAudioGroupRow = memo(AudioGroupRow);

const FileRow = ({
  file,
  index,
  onOpen,
  onOpenActions,
  selectionActive,
  selected,
  onToggleSelection,
}: FileRowProps) => {
  const { colors } = useAppColors();
  const { t } = useLanguage();
  const entrance = useEntrance();
  const iconName = getFileIcon(file.mimeType) as keyof typeof MaterialCommunityIcons.glyphMap;
  const isImage = isImageFile(file.mimeType, file.displayName, file.uri);

  return (
    <Animated.View
      entering={entrance(index)}
      style={{
        backgroundColor: colors.surfaceVariant,
        borderRadius: ui.radius.md,
        paddingHorizontal: ui.space.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: ui.space.md,
      }}
    >
      <PressableScale
        onPress={() => {
          if (selectionActive) {
            onToggleSelection(file);
            return;
          }
          onOpen(file);
        }}
        onLongPress={() => {
          onToggleSelection(file);
        }}
        accessibilityRole="button"
        accessibilityLabel={file.displayName}
        accessibilityHint={t('editor.selectAttachmentsHint')}
        accessibilityState={{ selected }}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: ui.space.md,
          paddingVertical: ui.space.md,
        }}
      >
        {isImage ? (
          <Image
            source={{ uri: file.uri }}
            style={{ width: 44, height: 44, borderRadius: ui.radius.sm }}
            resizeMode="cover"
          />
        ) : (
          <MaterialCommunityIcons name={iconName} size={22} color={colors.textSecondary} />
        )}
        <AppText variant="bodySmall" numberOfLines={2} style={{ flex: 1 }}>
          {file.displayName}
        </AppText>
      </PressableScale>
      {selectionActive ? (
        <IconButton
          icon={selected ? 'checkbox-marked' : 'checkbox-blank-outline'}
          size={24}
          onPress={() => onToggleSelection(file)}
          accessibilityLabel={t('editor.selectAttachments')}
          accessibilityState={{ selected }}
        />
      ) : (
        <IconButton icon="dots-vertical" size={20} onPress={() => onOpenActions(file)} />
      )}
    </Animated.View>
  );
};

const MemoFileRow = memo(FileRow);

export const EditorAttachments = forwardRef<AudioAttachmentHandle, EditorAttachmentsProps>(function EditorAttachments({
  audioGroups,
  files,
  recordingActive,
  recordingGroupId,
  recordingPaused,
  onOpenGroupActions,
  onOpenFile,
  onOpenFileActions,
  selectionActive,
  selectedAttachmentKeys,
  onToggleAudioSelection,
  onToggleFileSelection,
  header,
  footer,
  contentContainerStyle,
}, ref) {
  const { t } = useLanguage();
  const { colors } = useAppColors();
  const [isPlaying, setIsPlaying] = useState(false);
  const [playingGroupId, setPlayingGroupId] = useState<string | null>(null);
  const [playbackPositionMillis, setPlaybackPositionMillis] = useState(0);
  const [playbackDurationMillis, setPlaybackDurationMillis] = useState(0);
  const recordingSeconds = useRecordingSeconds(
    recordingActive && recordingGroupId !== null,
    recordingPaused
  );
  const soundRef = useRef<Audio.Sound | null>(null);
  const playbackQueueRef = useRef<PlaybackQueue | null>(null);
  const stopCurrentPlayback = useCallback(async () => {
    // Invalidate pending loads before awaiting native cleanup. A late callback
    // from this sound must never advance or stop a newly selected recording.
    const sound = soundRef.current;
    soundRef.current = null;
    playbackQueueRef.current = null;
    setIsPlaying(false);
    setPlayingGroupId(null);
    setPlaybackPositionMillis(0);
    setPlaybackDurationMillis(0);
    if (sound) {
      sound.setOnPlaybackStatusUpdate(null);
      await sound.unloadAsync().catch(() => undefined);
    }
  }, []);

  const playSegmentQueue = useCallback(async (groupId: string): Promise<void> => {
    const queue = playbackQueueRef.current;
    if (!queue) {
      return;
    }

    if (queue.nextIndex >= queue.segments.length) {
      await stopCurrentPlayback();
      return;
    }

    const segment = queue.segments[queue.nextIndex];
    queue.nextIndex += 1;

    const currentSound = soundRef.current;
    if (currentSound) {
      soundRef.current = null;
      currentSound.setOnPlaybackStatusUpdate(null);
      await currentSound.unloadAsync().catch(() => undefined);
      if (playbackQueueRef.current !== queue) return;
    }

    const { sound } = await Audio.Sound.createAsync({ uri: segment.uri });
    if (playbackQueueRef.current !== queue) {
      await sound.unloadAsync().catch(() => undefined);
      return;
    }
    soundRef.current = sound;

    sound.setOnPlaybackStatusUpdate((status) => {
      if (!status.isLoaded || playbackQueueRef.current !== queue || soundRef.current !== sound) {
        return;
      }

      const elapsed = queue.startedAtMillis + status.positionMillis;
      const duration = queue.startedAtMillis + (status.durationMillis ?? 0);
      setPlaybackPositionMillis(elapsed);
      setPlaybackDurationMillis(duration);

      if (status.didJustFinish) {
        queue.startedAtMillis += status.durationMillis ?? 0;
        void playSegmentQueue(groupId).catch(async (error) => {
          if (playbackQueueRef.current !== queue) return;
          console.warn('Failed to continue audio queue:', error);
          await stopCurrentPlayback();
          Alert.alert(t('common.error'), t('editor.audioPlayError'));
        });
      }
    });

    if (AppState.currentState === 'background') {
      await stopCurrentPlayback();
      return;
    }
    const isForeground = () => AppState.currentState === 'active';
    try {
      await sound.playAsync();
    } catch (error) {
      // expo-av can retain a stale paused flag after the Android activity resumes.
      if (Platform.OS !== 'android' || !isForeground() ||
          !String(error).includes('This experience is currently in the background')) throw error;
      if (playbackQueueRef.current !== queue) return;
      await Audio.setAudioModeAsync({ staysActiveInBackground: true });
      try {
        if (playbackQueueRef.current !== queue) return;
        if (!isForeground()) {
          await stopCurrentPlayback();
          return;
        }
        await sound.playAsync();
      } finally {
        await Audio.setAudioModeAsync({ staysActiveInBackground: false });
      }
    }
  }, [stopCurrentPlayback, t]);

  const togglePlayback = useCallback(async (groupId: string, segments: NoteAudioDraft[]) => {
    if (!segments.length) return;
    const sameGroup = playbackQueueRef.current?.groupId === groupId;
    const stopped = stopCurrentPlayback();
    if (sameGroup) return stopped;

    const queue = { groupId, segments, nextIndex: 0, startedAtMillis: 0 };
    playbackQueueRef.current = queue;
    try {
      await stopped;
      if (playbackQueueRef.current !== queue) return;
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      if (playbackQueueRef.current !== queue) return;
      setIsPlaying(true);
      setPlayingGroupId(groupId);
      setPlaybackPositionMillis(0);
      setPlaybackDurationMillis(0);
      await playSegmentQueue(groupId);
    } catch (error) {
      if (playbackQueueRef.current !== queue) return;
      console.warn('Failed to play audio:', error);
      await stopCurrentPlayback();
      Alert.alert(t('common.error'), t('editor.audioPlayError'));
    }
  }, [playSegmentQueue, stopCurrentPlayback, t]);

  const toggleGroupPlayback = useCallback(async (groupId: string) => {
    const group = audioGroups.find((item) => item.groupId === groupId);
    if (!group || group.segments.length === 0) {
      return;
    }
    await togglePlayback(groupId, group.segments);
  }, [audioGroups, togglePlayback]);

  useImperativeHandle(
    ref,
    () => ({ stopPlayback: stopCurrentPlayback, toggleGroupPlayback }),
    [stopCurrentPlayback, toggleGroupPlayback],
  );

  useEffect(() => {
    if (playingGroupId && !audioGroups.some((group) => group.groupId === playingGroupId)) {
      void stopCurrentPlayback();
    }
  }, [audioGroups, playingGroupId, stopCurrentPlayback]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (Platform.OS === 'android' && state === 'background' && playbackQueueRef.current) {
        void stopCurrentPlayback();
      }
    });
    return () => {
      subscription.remove();
      void stopCurrentPlayback();
    };
  }, [stopCurrentPlayback]);

  const sections = useMemo<AttachmentSection[]>(
    () => {
      const availableSections: AttachmentSection[] = [
        {
          key: 'audio',
          title: t('editor.audioSection'),
          data: audioGroups.map<AudioRow>((group) => ({ kind: 'audio', group })),
        },
        {
          key: 'files',
          title: t('editor.fileSection'),
          data: files.map<FileRow>((file) => ({ kind: 'file', file })),
        },
      ];
      return availableSections.filter((section) => section.data.length > 0);
    },
    [audioGroups, files, t]
  );

  const renderItem = useCallback((info: SectionListRenderItemInfo<AttachmentRow, AttachmentSection>) => {
    const { item, index } = info;
    if (item.kind === 'audio') {
      const isCurrent = isPlaying && playingGroupId === item.group.groupId;
      const progress = isCurrent && playbackDurationMillis > 0
        ? Math.min(1, Math.max(0, playbackPositionMillis / playbackDurationMillis))
        : 0;
      return (
        <MemoAudioGroupRow
          group={item.group}
          isCurrent={isCurrent}
          progress={progress}
          playbackPositionMillis={isCurrent ? playbackPositionMillis : 0}
          playbackDurationMillis={isCurrent ? playbackDurationMillis : 0}
          recordingActive={recordingActive}
          recordingGroupId={recordingGroupId}
          recordingPaused={recordingPaused}
          recordingSeconds={recordingGroupId === item.group.groupId ? recordingSeconds : 0}
          index={index}
          onTogglePlayback={togglePlayback}
          onOpenActions={onOpenGroupActions}
          selectionActive={selectionActive}
          selected={selectedAttachmentKeys.has(audioSelectionKey(item.group.groupId))}
          onToggleSelection={onToggleAudioSelection}
        />
      );
    }

    return (
      <MemoFileRow
        file={item.file}
        index={index}
        onOpen={onOpenFile}
        onOpenActions={onOpenFileActions}
        selectionActive={selectionActive}
        selected={selectedAttachmentKeys.has(fileSelectionKey(item.file))}
        onToggleSelection={onToggleFileSelection}
      />
    );
  }, [
    isPlaying,
    onOpenFile,
    onOpenFileActions,
    onOpenGroupActions,
    onToggleAudioSelection,
    onToggleFileSelection,
    playbackDurationMillis,
    playbackPositionMillis,
    playingGroupId,
    recordingActive,
    recordingGroupId,
    recordingPaused,
    recordingSeconds,
    selectedAttachmentKeys,
    selectionActive,
    togglePlayback,
  ]);

  const renderSectionHeader = useCallback(({ section }: { section: AttachmentSection }) => (
    <View style={{ marginTop: ui.space.lg, marginBottom: ui.space.sm }}>
      <AppText variant="headline">{section.title}</AppText>
      {!selectionActive ? (
        <AppText variant="caption" color={colors.textSecondary}>
          {t('editor.selectAttachmentsHint')}
        </AppText>
      ) : null}
    </View>
  ), [colors.textSecondary, selectionActive, t]);

  return (
    <SectionList<AttachmentRow, AttachmentSection>
      sections={sections}
      keyExtractor={(item) => item.kind === 'audio'
        ? `audio:${item.group.groupId}`
        : `file:${item.file.portableId ?? item.file.uri}`}
      renderItem={renderItem}
      renderSectionHeader={renderSectionHeader}
      ItemSeparatorComponent={AttachmentSeparator}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      updateCellsBatchingPeriod={50}
      windowSize={7}
      removeClippedSubviews={false}
      stickySectionHeadersEnabled={false}
    />
  );
});
