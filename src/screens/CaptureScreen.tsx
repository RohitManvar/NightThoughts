import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Linking,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconButton } from '../components/Button';
import MoonButton from '../components/MoonButton';
import { transcriptPlaceholder } from '../components/NoteRow';
import { type } from '../components/text';
import { createPendingNote } from '../database/db';
import { useNote } from '../hooks/useNotes';
import { audioService } from '../services/audioService';
import { endLockScreenSession, setKeepAwake } from '../services/nativeBridge';
import { enqueueTranscription } from '../services/transcriptionQueue';
import { useTheme } from '../ThemeContext';
import { fonts, spacing } from '../theme';
import { RootStackParamList } from '../types';
import { formatDuration } from '../utils/formatDuration';
import { encodeWaveform } from '../utils/waveform';

type Phase = 'ready' | 'starting' | 'recording' | 'saving' | 'saved';

/** Falling asleep mid-sentence shouldn't record until morning. */
const MAX_SECONDS = 10 * 60;
const MIN_SECONDS = 0.8;

async function requestMicrophone(): Promise<'granted' | 'denied' | 'blocked'> {
  if (Platform.OS !== 'android') return 'granted';
  const { RECORD_AUDIO, WRITE_EXTERNAL_STORAGE } =
    PermissionsAndroid.PERMISSIONS;
  const { GRANTED, NEVER_ASK_AGAIN } = PermissionsAndroid.RESULTS;
  const wanted = [RECORD_AUDIO];
  // The recorder library insists on storage access before Android 10.
  if (Number(Platform.Version) < 29) wanted.push(WRITE_EXTERNAL_STORAGE);
  const results = Object.values(
    await PermissionsAndroid.requestMultiple(wanted),
  );
  if (results.every(r => r === GRANTED)) return 'granted';
  return results.includes(NEVER_ASK_AGAIN) ? 'blocked' : 'denied';
}

export default function CaptureScreen() {
  const navigation = useNavigation();
  const { autoStartKey } =
    useRoute<RouteProp<RootStackParamList, 'Capture'>>().params ?? {};
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const [phase, setPhaseState] = useState<Phase>('ready');
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const [message, setMessage] = useState('');
  const [noteId, setNoteId] = useState<number | null>(null);
  const note = useNote(noteId);

  // Refs because recording must be finished from callbacks and on unmount.
  const phaseRef = useRef<Phase>('ready');
  const mounted = useRef(true);
  const pathRef = useRef('');
  const secondsRef = useRef(0);
  const levels = useRef<number[]>([]);

  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  /** Ends the recording and stores the audio before anything else happens. */
  const finish = useCallback(async () => {
    if (phaseRef.current !== 'recording') return;
    setPhase('saving');
    setKeepAwake(false);
    try {
      await audioService.stop();
      if (secondsRef.current < MIN_SECONDS) {
        await audioService.discard(pathRef.current);
        setMessage('That was too short to keep. Tap the moon to try again.');
        setPhase('ready');
        return;
      }
      const id = await createPendingNote({
        audioPath: pathRef.current,
        duration: secondsRef.current,
        waveform: encodeWaveform(levels.current),
      });
      setNoteId(id);
      setPhase('saved');
      enqueueTranscription(id);
    } catch (e) {
      console.warn('[NightThoughts] Could not save recording:', e);
      setMessage('That recording couldn’t be saved. Tap the moon to try again.');
      setPhase('ready');
    }
  }, [setPhase]);

  const start = useCallback(async () => {
    if (phaseRef.current !== 'ready' && phaseRef.current !== 'saved') return;
    setPhase('starting');
    setMessage('');
    setNoteId(null);
    setSeconds(0);
    secondsRef.current = 0;
    levels.current = [];

    try {
      const access = await requestMicrophone();
      if (access !== 'granted') {
        setPhase('ready');
        setMessage('Night Thoughts needs the microphone to hear you.');
        if (access === 'blocked') {
          Alert.alert(
            'Microphone is turned off',
            'Allow the microphone for Night Thoughts in your phone’s settings.',
            [
              { text: 'Not now', style: 'cancel' },
              { text: 'Open settings', onPress: () => Linking.openSettings() },
            ],
          );
        }
        return;
      }
      if (!mounted.current) return;
      pathRef.current = await audioService.start((elapsed, loudness) => {
        secondsRef.current = elapsed;
        levels.current.push(loudness);
        setSeconds(elapsed);
        setLevel(loudness);
        if (elapsed >= MAX_SECONDS) finish();
      });
      setKeepAwake(true);
      setPhase('recording');
      if (!mounted.current) finish(); // closed while the mic was opening
    } catch (e) {
      console.warn('[NightThoughts] Could not start recording:', e);
      setPhase('ready');
      setMessage(
        'The microphone didn’t start. Another app may be using it. Tap the moon to try again.',
      );
    }
  }, [finish, setPhase]);

  useEffect(() => {
    if (autoStartKey) start();
  }, [autoStartKey, start]);

  // Leaving always keeps the recording: Android silences the mic in the
  // background, so save what we have instead of recording nothing.
  useEffect(() => {
    mounted.current = true;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background') finish();
    });
    return () => {
      mounted.current = false;
      sub.remove();
      finish();
    };
  }, [finish]);

  // Before the closing animation, which would show saved notes underneath.
  useEffect(
    () => navigation.addListener('beforeRemove', endLockScreenSession),
    [navigation],
  );

  function confirmDiscard() {
    Alert.alert('Discard this recording?', 'It can’t be recovered.', [
      { text: 'Keep recording', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: async () => {
          if (phaseRef.current !== 'recording') return;
          setPhase('saving');
          setKeepAwake(false);
          await audioService.stop().catch(() => {});
          await audioService.discard(pathRef.current);
          setPhase('ready');
          navigation.goBack();
        },
      },
    ]);
  }

  const listening = phase === 'recording' || phase === 'saving';

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.bg,
          paddingTop: insets.top + spacing.sm,
          paddingBottom: insets.bottom + spacing.lg,
        },
      ]}>
      <View style={styles.top}>
        {!listening && (
          <IconButton
            icon="close"
            label="Close"
            onPress={() => navigation.goBack()}
          />
        )}
      </View>

      {phase === 'saved' ? (
        <>
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.saved}
            showsVerticalScrollIndicator={false}>
            <Text
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={[type.title, { color: colors.text }]}>
              Saved. You can let it go now.
            </Text>
            <Text
              accessibilityLiveRegion="polite"
              style={[
                styles.words,
                { color: note?.transcript ? colors.text : colors.textDim },
                !note?.transcript && { fontFamily: fonts.voiceItalic },
              ]}>
              {note ? note.transcript || transcriptPlaceholder(note) : ''}
            </Text>
            {note?.status === 'pending' && (
              <Text style={[type.small, { color: colors.textDim }]}>
                No need to wait. The recording is safe, and the words will be in
                Thoughts.
              </Text>
            )}
          </ScrollView>
          <Button label="Done" onPress={() => navigation.goBack()} />
          <Button
            label="Add another"
            icon="microphone"
            variant="quiet"
            onPress={start}
          />
        </>
      ) : (
        <>
          <View style={styles.stage}>
            <MoonButton
              size={200}
              recording={listening}
              level={listening ? level : 0}
              label={listening ? 'Finish and save' : 'Start recording'}
              onPress={listening ? finish : start}
            />
          </View>
          <View style={styles.status}>
            <Text style={[styles.timer, { color: colors.text }]}>
              {listening ? formatDuration(seconds) : ' '}
            </Text>
            <Text
              accessibilityLiveRegion="polite"
              style={[type.body, styles.message, { color: colors.textDim }]}>
              {listening
                ? 'Tap the moon when you’re done'
                : message || (phase === 'ready' ? 'Tap the moon and talk' : ' ')}
            </Text>
          </View>
          <View style={styles.discard}>
            {phase === 'recording' && (
              <Button label="Discard" variant="quiet" onPress={confirmDiscard} />
            )}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.lg },
  flex: { flex: 1 },
  top: { height: 48, marginLeft: -12, flexDirection: 'row' },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  status: { alignItems: 'center', gap: spacing.xs, minHeight: 120 },
  timer: {
    fontSize: 40,
    fontWeight: '300',
    fontVariant: ['tabular-nums'],
  },
  message: { textAlign: 'center', maxWidth: 300 },
  discard: { height: 52, alignItems: 'center' },
  saved: { paddingTop: spacing.xl, paddingBottom: spacing.lg, gap: spacing.lg },
  words: { fontFamily: fonts.voice, fontSize: 22, lineHeight: 32 },
});
