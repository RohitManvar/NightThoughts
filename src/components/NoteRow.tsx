import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import dayjs from 'dayjs';
import { setNoteCompleted } from '../database/db';
import { TAG_META, parseTags } from '../services/taggingService';
import { useTheme } from '../ThemeContext';
import { fonts, spacing } from '../theme';
import { Note } from '../types';
import { formatDuration } from '../utils/formatDuration';

interface Props {
  note: Note;
  onPress: () => void;
}

/** What to show in place of words when a note has none. */
export function transcriptPlaceholder(note: Note): string {
  if (note.status === 'pending') return 'Writing this down…';
  if (note.status === 'failed') return 'Couldn’t write this one down';
  return 'No words in this one';
}

export default function NoteRow({ note, onPress }: Props) {
  const { colors } = useTheme();
  const tags = parseTags(note.tags);
  const isTodo = tags.includes('todo');
  const completed = note.completed === 1;
  const meta = [
    dayjs(note.createdAt).format('h:mm A'),
    formatDuration(note.duration),
    ...tags.map(t => TAG_META[t].label),
  ];

  return (
    <View style={[styles.row, { borderBottomColor: colors.line }]}>
      {isTodo && (
        <Pressable
          onPress={() => {
            setNoteCompleted(note.id, !completed).catch(() => {});
          }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: completed }}
          accessibilityLabel={`Done: ${note.title}`}
          style={styles.check}>
          <Icon
            name={completed ? 'check-circle' : 'circle-outline'}
            size={24}
            color={completed ? colors.moon : colors.textDim}
          />
        </Pressable>
      )}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}>
        <Text
          numberOfLines={3}
          style={[
            styles.words,
            { color: colors.text },
            (!note.transcript || completed) && { color: colors.textDim },
            !note.transcript && { fontFamily: fonts.voiceItalic },
            completed && styles.struck,
          ]}>
          {note.transcript || transcriptPlaceholder(note)}
        </Text>
        <Text style={[styles.meta, { color: colors.textDim }]}>
          {meta.join('   ')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  check: {
    width: 48,
    marginLeft: -12,
    paddingTop: spacing.md,
    alignItems: 'center',
  },
  body: { flex: 1, paddingVertical: spacing.md },
  words: { fontFamily: fonts.voice, fontSize: 19, lineHeight: 26 },
  struck: { textDecorationLine: 'line-through' },
  meta: { fontSize: 13, marginTop: 6, fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.6 },
});
