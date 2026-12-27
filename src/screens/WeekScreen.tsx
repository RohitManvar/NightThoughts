import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Moon from '../components/Moon';
import { type } from '../components/text';
import { useNotes } from '../hooks/useNotes';
import { computeDigest } from '../services/digestService';
import { ALL_TAGS, TAG_META } from '../services/taggingService';
import { useTheme } from '../ThemeContext';
import { fonts, radius, spacing } from '../theme';

/** More thoughts, fuller moon. Four or more is a full one. */
const PHASE_BY_COUNT = [0, 0.14, 0.25, 0.36, 0.5];

function spokenTime(seconds: number): string {
  if (seconds < 60) return `${seconds} seconds`;
  const minutes = Math.round(seconds / 60);
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

export default function WeekScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const notes = useNotes();
  const digest = useMemo(() => computeDigest(notes ?? []), [notes]);
  if (!notes) {
    return <View style={[styles.flex, { backgroundColor: colors.bg }]} />;
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg },
      ]}
      showsVerticalScrollIndicator={false}>
      <Text
        accessibilityRole="header"
        style={[type.title, { color: colors.text }]}>
        Your last seven nights
      </Text>
      <Text style={[type.body, styles.summary, { color: colors.textDim }]}>
        {digest.count === 0
          ? 'Nothing recorded this week. A quiet mind is a good thing too.'
          : `You put down ${digest.count} ${
              digest.count === 1 ? 'thought' : 'thoughts'
            } in ${spokenTime(digest.seconds)} of talking.`}
      </Text>

      <View style={[styles.nights, { backgroundColor: colors.surface }]}>
        {digest.nights.map(night => (
          <View
            key={night.date}
            accessible
            accessibilityLabel={`${night.isTonight ? 'Today' : night.label}: ${
              night.count
            } ${night.count === 1 ? 'thought' : 'thoughts'}`}
            style={styles.night}>
            {night.count > 0 ? (
              <Moon size={30} phase={PHASE_BY_COUNT[Math.min(night.count, 4)]} />
            ) : (
              <View style={[styles.newMoon, { borderColor: colors.moonShadow }]} />
            )}
            <Text
              style={[
                styles.count,
                { color: night.count ? colors.text : colors.textDim },
              ]}>
              {night.count}
            </Text>
            <Text
              style={[
                styles.day,
                { color: night.isTonight ? colors.text : colors.textDim },
              ]}>
              {night.isTonight ? 'Today' : night.label}
            </Text>
          </View>
        ))}
      </View>
      <Text style={[type.small, styles.caption, { color: colors.textDim }]}>
        The more you let go of, the fuller the moon.
        {digest.streak > 1 ? ` ${digest.streak} nights in a row.` : ''}
      </Text>

      <Text
        accessibilityRole="header"
        style={[type.heading, styles.heading, { color: colors.textDim }]}>
        What they were about
      </Text>
      {ALL_TAGS.map(tag => (
        <View
          key={tag}
          style={[styles.tag, { borderBottomColor: colors.line }]}>
          <Icon name={TAG_META[tag].icon} size={20} color={colors.textDim} />
          <Text style={[styles.tagLabel, { color: colors.text }]}>
            {TAG_META[tag].plural}
          </Text>
          <Text style={[styles.tagCount, { color: colors.text }]}>
            {digest.tagCounts[tag]}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  summary: { marginTop: spacing.sm },
  nights: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xs,
    marginTop: spacing.lg,
  },
  night: { flex: 1, alignItems: 'center' },
  newMoon: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5 },
  count: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: spacing.sm,
    fontVariant: ['tabular-nums'],
  },
  day: { fontSize: 12, marginTop: 2 },
  caption: { marginTop: spacing.sm },
  heading: { marginTop: spacing.xl, marginBottom: spacing.xs },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tagLabel: { flex: 1, fontFamily: fonts.voice, fontSize: 19 },
  tagCount: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
