import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  CompositeNavigationProp,
  useNavigation,
} from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import dayjs from 'dayjs';
import { IconButton } from '../components/Button';
import MoonButton from '../components/MoonButton';
import NoteRow from '../components/NoteRow';
import { type } from '../components/text';
import { useNotes } from '../hooks/useNotes';
import { parseTags } from '../services/taggingService';
import { useTheme } from '../ThemeContext';
import { spacing } from '../theme';
import { Note, RootStackParamList, TabParamList } from '../types';
import { moonPhase } from '../utils/moonPhase';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Tonight'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const MAX_TODOS = 3;
const MAX_RECENT = 4;

function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 18) return 'What’s on your mind?';
  return 'What’s still on your mind?';
}

export default function TonightScreen() {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const notes = useNotes();
  const now = dayjs();

  const todos = (notes ?? [])
    .filter(n => !n.completed && parseTags(n.tags).includes('todo'))
    .slice(0, MAX_TODOS);
  const recent = (notes ?? [])
    .filter(n => !todos.includes(n))
    .slice(0, MAX_RECENT);

  const row = (note: Note) => (
    <NoteRow
      key={note.id}
      note={note}
      onPress={() => navigation.navigate('Thought', { noteId: note.id })}
    />
  );

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.sm },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.top}>
        <Text style={[type.small, { color: colors.textDim }]}>
          {now.format('dddd, MMMM D')}, {moonPhase().name.toLowerCase()}
        </Text>
        <IconButton
          icon="cog-outline"
          label="Settings"
          onPress={() => navigation.navigate('Settings')}
        />
      </View>
      <Text
        accessibilityRole="header"
        style={[type.title, { color: colors.text }]}>
        {greeting(now.hour())}
      </Text>

      <View style={styles.moon}>
        <MoonButton
          size={184}
          label="Record a thought"
          onPress={() =>
            navigation.navigate('Capture', { autoStartKey: Date.now() })
          }
        />
      </View>
      <View style={styles.hint}>
        <Icon name="microphone" size={18} color={colors.text} />
        <Text style={[type.heading, { color: colors.text }]}>
          Tap the moon and talk
        </Text>
      </View>

      {notes?.length === 0 && (
        <Text style={[type.body, styles.empty, { color: colors.textDim }]}>
          Say whatever is keeping you up. It’s saved as audio, then written down
          on this phone. Nothing is uploaded.
        </Text>
      )}

      {todos.length > 0 && (
        <View style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[type.heading, { color: colors.textDim }]}>
            To do in the morning
          </Text>
          {todos.map(row)}
        </View>
      )}

      {recent.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionTop}>
            <Text
              accessibilityRole="header"
              style={[type.heading, { color: colors.textDim }]}>
              Lately
            </Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={14}
              onPress={() => navigation.navigate('Thoughts')}>
              <Text style={[type.heading, { color: colors.text }]}>
                See all
              </Text>
            </Pressable>
          </View>
          {recent.map(row)}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: -12,
  },
  moon: { alignItems: 'center', paddingTop: 76, paddingBottom: 68 },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  empty: {
    textAlign: 'center',
    alignSelf: 'center',
    maxWidth: 300,
    marginTop: spacing.md,
  },
  section: { marginTop: spacing.xl },
  sectionTop: { flexDirection: 'row', justifyContent: 'space-between' },
});
