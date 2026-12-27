import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CompositeNavigationProp,
  useNavigation,
} from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Chip, IconButton } from '../components/Button';
import NoteRow from '../components/NoteRow';
import { type } from '../components/text';
import { useNotes } from '../hooks/useNotes';
import { ALL_TAGS, TAG_META, Tag } from '../services/taggingService';
import { useTheme } from '../ThemeContext';
import { radius, spacing } from '../theme';
import { Note, RootStackParamList, TabParamList } from '../types';
import { nightKey, nightLabel } from '../utils/night';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Thoughts'>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface Section {
  key: string;
  title: string;
  data: Note[];
}

function groupByNight(notes: Note[]): Section[] {
  const sections: Section[] = [];
  for (const note of notes) {
    const key = nightKey(note.createdAt);
    let section = sections[sections.length - 1];
    if (section?.key !== key) {
      section = { key, title: nightLabel(note.createdAt), data: [] };
      sections.push(section);
    }
    section.data.push(note);
  }
  return sections;
}

export default function ThoughtsScreen() {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState<Tag | null>(null);
  const notes = useNotes({
    search: search || undefined,
    tag: tag ?? undefined,
  });
  const sections = useMemo(() => groupByNight(notes ?? []), [notes]);
  const filtering = !!search || !!tag;

  useEffect(() => {
    const handle = setTimeout(() => setSearch(input.trim()), 200);
    return () => clearTimeout(handle);
  }, [input]);

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.bg, paddingTop: insets.top + spacing.lg },
      ]}>
      <Text
        accessibilityRole="header"
        style={[type.title, { color: colors.text }]}>
        Thoughts
      </Text>

      <View style={[styles.search, { backgroundColor: colors.surface }]}>
        <Icon name="magnify" size={20} color={colors.textDim} />
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="Search what you said"
          placeholderTextColor={colors.textDim}
          accessibilityLabel="Search what you said"
          selectionColor={colors.moon}
          returnKeyType="search"
          value={input}
          onChangeText={setInput}
        />
        {!!input && (
          <IconButton
            icon="close"
            label="Clear search"
            onPress={() => setInput('')}
          />
        )}
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.bleed}
          contentContainerStyle={styles.chips}>
          <Chip label="All" selected={!tag} onPress={() => setTag(null)} />
          {ALL_TAGS.map(t => (
            <Chip
              key={t}
              label={TAG_META[t].plural}
              icon={TAG_META[t].icon}
              selected={tag === t}
              onPress={() => setTag(tag === t ? null : t)}
            />
          ))}
        </ScrollView>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={n => String(n.id)}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        renderSectionHeader={({ section }) => (
          <Text
            accessibilityRole="header"
            style={[type.heading, styles.night, { color: colors.textDim }]}>
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => (
          <NoteRow
            note={item}
            onPress={() => navigation.navigate('Thought', { noteId: item.id })}
          />
        )}
        ListEmptyComponent={
          notes ? (
            <Text style={[type.body, styles.empty, { color: colors.textDim }]}>
              {filtering
                ? 'Nothing here matches. Try another word, or show all thoughts.'
                : 'Your thoughts will be here, grouped by night. Record the first one from Tonight.'}
            </Text>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.lg },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderRadius: radius.md,
    paddingLeft: spacing.md,
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: 10 },
  bleed: { marginHorizontal: -spacing.lg },
  chips: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  list: { paddingBottom: spacing.xl },
  night: { marginTop: spacing.md },
  empty: { marginTop: spacing.lg, maxWidth: 320 },
});
