import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import dayjs from 'dayjs';
import { Button, Chip, IconButton } from '../components/Button';
import { type } from '../components/text';
import { getNotes, getSetting, setSetting } from '../database/db';
import { notesToMarkdown } from '../services/exportService';
import { LANGUAGES, LANGUAGE_KEY } from '../services/languages';
import { saveTextFile } from '../services/nativeBridge';
import {
  disableReminder,
  enableReminder,
  getReminderTime,
  isReminderEnabled,
  setReminderTime,
} from '../services/reminderService';
import { ThemeMode, useTheme } from '../ThemeContext';
import { radius, spacing } from '../theme';
import { shiftTime } from '../utils/shiftTime';

const THEMES: { mode: ThemeMode; label: string; icon: string }[] = [
  { mode: 'dark', label: 'Night', icon: 'weather-night' },
  { mode: 'light', label: 'Day', icon: 'white-balance-sunny' },
  { mode: 'system', label: 'Match phone', icon: 'theme-light-dark' },
];

const TIME_STEP_MINUTES = 15;

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[type.heading, { color: colors.textDim }]}>
        {title}
      </Text>
      <View style={[styles.panel, { backgroundColor: colors.surface }]}>
        {children}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors, mode, setMode } = useTheme();
  const [reminderOn, setReminderOn] = useState(false);
  const [time, setTime] = useState('22:00');
  const [language, setLanguage] = useState('auto');
  const [choosingLanguage, setChoosingLanguage] = useState(false);

  useEffect(() => {
    isReminderEnabled().then(setReminderOn).catch(() => {});
    getReminderTime().then(setTime).catch(() => {});
    getSetting(LANGUAGE_KEY)
      .then(saved => saved && setLanguage(saved))
      .catch(() => {});
  }, []);

  async function toggleReminder(on: boolean) {
    setReminderOn(on);
    try {
      if (!on) {
        await disableReminder();
      } else if (!(await enableReminder())) {
        setReminderOn(false);
        Alert.alert(
          'Notifications are turned off',
          'Allow notifications for Night Thoughts in your phone’s settings.',
        );
      }
    } catch {
      setReminderOn(!on);
      Alert.alert('The reminder didn’t change', 'Please try again.');
    }
  }

  async function moveReminder(minutes: number) {
    const previous = time;
    const next = shiftTime(time, minutes);
    setTime(next);
    try {
      await setReminderTime(next);
    } catch {
      setTime(previous);
      Alert.alert('The reminder time didn’t change', 'Please try again.');
    }
  }

  function chooseLanguage(code: string) {
    setLanguage(code);
    setChoosingLanguage(false);
    setSetting(LANGUAGE_KEY, code).catch(() => {});
  }

  async function exportThoughts() {
    try {
      const notes = await getNotes();
      if (notes.length === 0) {
        Alert.alert('Nothing to export yet', 'Record a thought first.');
        return;
      }
      const name = `night-thoughts-${dayjs().format('YYYY-MM-DD')}.md`;
      if (await saveTextFile(name, notesToMarkdown(notes))) {
        Alert.alert('Exported', `Saved ${notes.length} thoughts to ${name}.`);
      }
    } catch {
      Alert.alert('The export didn’t finish', 'Please try again.');
    }
  }

  const text = { color: colors.text };
  const dim = { color: colors.textDim };

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        paddingTop: insets.top + spacing.sm,
        paddingBottom: insets.bottom + spacing.xl,
      }}
      showsVerticalScrollIndicator={false}>
      <View style={styles.back}>
        <IconButton
          icon="arrow-left"
          label="Back"
          onPress={() => navigation.goBack()}
        />
      </View>
      <Text accessibilityRole="header" style={[type.title, text]}>
        Settings
      </Text>

      <Section title="Bedtime reminder">
        <View style={styles.row}>
          <View style={styles.flex}>
            <Text style={[styles.label, text]}>Remind me every night</Text>
            <Text style={[type.small, dim]}>
              One quiet notification before you sleep
            </Text>
          </View>
          <Switch
            value={reminderOn}
            onValueChange={toggleReminder}
            accessibilityLabel="Remind me every night"
            trackColor={{ false: colors.surfaceHigh, true: colors.moon }}
            thumbColor={reminderOn ? colors.onMoon : colors.textDim}
          />
        </View>
        {reminderOn && (
          <View style={styles.time}>
            <IconButton
              icon="minus"
              label="15 minutes earlier"
              onPress={() => moveReminder(-TIME_STEP_MINUTES)}
            />
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.clock, text]}>
              {dayjs(`2000-01-01T${time}`).format('h:mm A')}
            </Text>
            <IconButton
              icon="plus"
              label="15 minutes later"
              onPress={() => moveReminder(TIME_STEP_MINUTES)}
            />
          </View>
        )}
      </Section>

      <Section title="Language you speak">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: choosingLanguage }}
          onPress={() => setChoosingLanguage(v => !v)}
          style={styles.row}>
          <Text style={[styles.label, styles.flex, text]}>
            {LANGUAGES.find(l => l.code === language)?.label ?? language}
          </Text>
          <Icon
            name={choosingLanguage ? 'chevron-up' : 'chevron-down'}
            size={22}
            color={colors.textDim}
          />
        </Pressable>
        {choosingLanguage ? (
          LANGUAGES.map(l => (
            <Pressable
              key={l.code}
              accessibilityRole="radio"
              accessibilityState={{ checked: l.code === language }}
              onPress={() => chooseLanguage(l.code)}
              style={styles.option}>
              <Text style={[type.body, styles.flex, text]}>{l.label}</Text>
              {l.code === language && (
                <Icon name="check" size={20} color={colors.text} />
              )}
            </Pressable>
          ))
        ) : (
          <Text style={[type.small, dim]}>
            Choosing one makes short recordings more accurate.
          </Text>
        )}
      </Section>

      <Section title="Appearance">
        <View style={styles.chips}>
          {THEMES.map(t => (
            <Chip
              key={t.mode}
              label={t.label}
              icon={t.icon}
              selected={mode === t.mode}
              onPress={() => setMode(t.mode)}
            />
          ))}
        </View>
      </Section>

      <Section title="Your data">
        <Text style={[type.body, text]}>
          Recordings and transcripts stay on this phone. Night Thoughts has no
          account, no server and no internet permission.
        </Text>
        <Text style={[type.small, dim]}>
          That also means there’s no backup. Uninstalling the app deletes
          everything, so export a copy of anything you want to keep.
        </Text>
        <View style={styles.export}>
          <Button
            label="Export as text"
            icon="tray-arrow-down"
            onPress={exportThoughts}
          />
        </View>
      </Section>

      <Text style={[type.small, styles.version, dim]}>Night Thoughts 2.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  back: { marginLeft: -12, marginBottom: spacing.sm },
  section: { marginTop: spacing.lg, gap: spacing.sm },
  panel: { borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
  },
  label: { fontSize: 16, fontWeight: '600' },
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  clock: {
    fontSize: 30,
    fontWeight: '300',
    minWidth: 140,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  export: { marginTop: spacing.xs },
  version: { textAlign: 'center', marginTop: spacing.xl },
});
