import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import dayjs from 'dayjs';
import { Button, Chip, IconButton } from '../components/Button';
import { transcriptPlaceholder } from '../components/NoteRow';
import { type } from '../components/text';
import Waveform from '../components/Waveform';
import { deleteNote, setNoteTags, updateNoteTranscript } from '../database/db';
import { useNote } from '../hooks/useNotes';
import { audioService } from '../services/audioService';
import { ALL_TAGS, TAG_META, Tag, parseTags } from '../services/taggingService';
import { retryTranscription } from '../services/transcriptionQueue';
import { useTheme } from '../ThemeContext';
import { fonts, radius, spacing } from '../theme';
import { Note, RootStackParamList } from '../types';
import { formatDuration } from '../utils/formatDuration';
import { decodeWaveform } from '../utils/waveform';

function Player({ note }: { note: Note }) {
  const { colors } = useTheme();
  const [state, setState] = useState<'stopped' | 'playing' | 'paused'>(
    'stopped',
  );
  const [position, setPosition] = useState(0);
  // The player's own clock can differ slightly from the recorded duration.
  const [duration, setDuration] = useState(note.duration);
  const peaks = useMemo(() => decodeWaveform(note.waveform), [note.waveform]);
  const busy = useRef(false);

  useEffect(
    () => () => {
      audioService.stopPlay();
    },
    [],
  );

  async function guarded(action: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    try {
      await action();
    } catch {
      setState('stopped');
      Alert.alert('Can’t play this recording', 'The audio file may be missing.');
    } finally {
      busy.current = false;
    }
  }

  async function begin() {
    await audioService.play(
      note.audioPath,
      (pos, length) => {
        setPosition(pos);
        if (length > 0) setDuration(length);
      },
      () => {
        setState('stopped');
        setPosition(0);
      },
    );
    setState('playing');
  }

  const toggle = () =>
    guarded(async () => {
      if (state === 'playing') {
        await audioService.pause();
        setState('paused');
      } else if (state === 'paused') {
        await audioService.resume();
        setState('playing');
      } else {
        await begin();
      }
    });

  const seek = (fraction: number) =>
    guarded(async () => {
      if (state === 'stopped') await begin();
      await audioService.seek(fraction * duration);
      setPosition(fraction * duration);
    });

  return (
    <View style={[styles.player, { backgroundColor: colors.surface }]}>
      <IconButton
        icon={state === 'playing' ? 'pause' : 'play'}
        label={state === 'playing' ? 'Pause' : 'Play recording'}
        onPress={toggle}
      />
      <Waveform
        peaks={peaks}
        progress={duration > 0 ? position / duration : 0}
        height={36}
        onSeek={seek}
      />
      <Text style={[type.small, styles.time, { color: colors.textDim }]}>
        {formatDuration(state === 'stopped' ? duration : position)}
      </Text>
    </View>
  );
}

export default function ThoughtScreen() {
  const { noteId } =
    useRoute<RouteProp<RootStackParamList, 'Thought'>>().params;
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const note = useNote(noteId);
  const [draft, setDraft] = useState<string | null>(null);

  const background = { backgroundColor: colors.bg };
  if (!note) return <View style={[styles.screen, background]} />;

  const tags = parseTags(note.tags);
  const created = dayjs(note.createdAt);

  function toggleTag(tag: Tag) {
    const next = tags.includes(tag)
      ? tags.filter(t => t !== tag)
      : [...tags, tag];
    setNoteTags(noteId, next).catch(() => {});
  }

  function share() {
    Share.share({ message: note!.transcript }).catch(() => {});
  }

  function confirmDelete() {
    Alert.alert(
      'Delete this thought?',
      'The recording and its words will be gone for good.',
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await audioService.stopPlay();
            await deleteNote(noteId);
            navigation.goBack();
          },
        },
      ],
    );
  }

  async function saveEdit() {
    try {
      await updateNoteTranscript(note!, (draft ?? '').trim());
      setDraft(null);
    } catch {
      Alert.alert('Couldn’t save your changes', 'Please try again.');
    }
  }

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[
        styles.screen,
        background,
        { paddingTop: insets.top + spacing.sm },
      ]}>
      <View style={styles.top}>
        <IconButton
          icon="arrow-left"
          label="Back"
          onPress={() => navigation.goBack()}
        />
        <View style={styles.actions}>
          {!!note.transcript && (
            <IconButton
              icon="share-variant-outline"
              label="Share"
              onPress={share}
            />
          )}
          <IconButton
            icon="trash-can-outline"
            label="Delete"
            onPress={confirmDelete}
          />
        </View>
      </View>

      <Text style={[type.small, styles.date, { color: colors.textDim }]}>
        {created.format('dddd, MMMM D [at] h:mm A')}
      </Text>

      {draft !== null ? (
        <View style={[styles.flex, { paddingBottom: insets.bottom }]}>
          <TextInput
            style={[styles.words, styles.editor, { color: colors.text }]}
            multiline
            autoFocus
            value={draft}
            onChangeText={setDraft}
            accessibilityLabel="Transcript"
            selectionColor={colors.moon}
            placeholder="Write what you meant to say"
            placeholderTextColor={colors.textDim}
          />
          <View style={styles.editActions}>
            <Button
              label="Cancel"
              variant="quiet"
              onPress={() => setDraft(null)}
            />
            <Button label="Save" onPress={saveEdit} />
          </View>
        </View>
      ) : (
        <>
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}>
            <Text
              selectable
              style={[
                styles.words,
                { color: note.transcript ? colors.text : colors.textDim },
                !note.transcript && { fontFamily: fonts.voiceItalic },
              ]}>
              {note.transcript || transcriptPlaceholder(note)}
            </Text>
            {note.status !== 'pending' && (
              <View style={styles.wordActions}>
                <Chip
                  label="Edit"
                  icon="pencil-outline"
                  selected={false}
                  onPress={() => setDraft(note.transcript)}
                />
                <Chip
                  label="Write it down again"
                  icon="refresh"
                  selected={false}
                  onPress={() => {
                    retryTranscription(noteId).catch(() => {});
                  }}
                />
              </View>
            )}
            <Text
              accessibilityRole="header"
              style={[type.heading, styles.kind, { color: colors.textDim }]}>
              This is
            </Text>
            <View style={styles.tags}>
              {ALL_TAGS.map(t => (
                <Chip
                  key={t}
                  label={TAG_META[t].label}
                  icon={TAG_META[t].icon}
                  selected={tags.includes(t)}
                  onPress={() => toggleTag(t)}
                />
              ))}
            </View>
          </ScrollView>
          <View style={{ paddingBottom: insets.bottom + spacing.md }}>
            <Player note={note} />
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.lg },
  flex: { flex: 1 },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: -12,
  },
  actions: { flexDirection: 'row' },
  date: { marginTop: spacing.md },
  scroll: { paddingTop: spacing.sm, paddingBottom: spacing.lg },
  words: { fontFamily: fonts.voice, fontSize: 24, lineHeight: 35 },
  wordActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  kind: { marginTop: spacing.xl, marginBottom: spacing.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  editor: {
    flex: 1,
    textAlignVertical: 'top',
    paddingHorizontal: 0,
    paddingTop: spacing.sm,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingVertical: spacing.sm,
  },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
    gap: spacing.xs,
  },
  time: {
    fontVariant: ['tabular-nums'],
    minWidth: 40,
    textAlign: 'right',
  },
});
