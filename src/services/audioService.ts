import AudioRecorderPlayer, {
  AudioEncoderAndroidType,
  AudioSourceAndroidType,
  OutputFormatAndroidType,
} from 'react-native-audio-recorder-player';
import RNFS from 'react-native-fs';
import { levelFromDb } from '../utils/waveform';

const recorder = new AudioRecorderPlayer();
const TICK_SECONDS = 0.1;

// Whisper works at 16 kHz mono. Android's defaults are lower than that.
const SPEECH_SETTINGS = {
  AudioSourceAndroid: AudioSourceAndroidType.MIC,
  OutputFormatAndroid: OutputFormatAndroidType.MPEG_4,
  AudioEncoderAndroid: AudioEncoderAndroidType.AAC,
  AudioSamplingRateAndroid: 16000,
  AudioChannelsAndroid: 1,
  AudioEncodingBitRateAndroid: 64000,
};

export const audioService = {
  /** onTick reports elapsed seconds and the current loudness from 0 to 1. */
  async start(onTick: (seconds: number, level: number) => void): Promise<string> {
    const path = `${RNFS.DocumentDirectoryPath}/thought_${Date.now()}.m4a`;
    await recorder.setSubscriptionDuration(TICK_SECONDS);
    recorder.addRecordBackListener(e =>
      onTick(e.currentPosition / 1000, levelFromDb(e.currentMetering)),
    );
    try {
      await recorder.startRecorder(path, SPEECH_SETTINGS, true);
    } catch (e) {
      recorder.removeRecordBackListener();
      throw e;
    }
    return path;
  },

  async stop(): Promise<void> {
    recorder.removeRecordBackListener();
    await recorder.stopRecorder();
  },

  async discard(path: string): Promise<void> {
    await RNFS.unlink(path).catch(() => {});
  },

  /** onProgress reports position and length in seconds; onEnd fires once. */
  async play(
    path: string,
    onProgress: (seconds: number, durationSeconds: number) => void,
    onEnd: () => void,
  ): Promise<void> {
    await recorder.setSubscriptionDuration(TICK_SECONDS);
    recorder.addPlayBackListener(e => {
      if (e.isFinished) {
        recorder.removePlayBackListener();
        recorder.stopPlayer().catch(() => {});
        onEnd();
        return;
      }
      onProgress(e.currentPosition / 1000, e.duration / 1000);
    });
    await recorder.startPlayer(path);
  },

  async pause(): Promise<void> {
    await recorder.pausePlayer();
  },

  async resume(): Promise<void> {
    await recorder.resumePlayer();
  },

  async seek(seconds: number): Promise<void> {
    await recorder.seekToPlayer(seconds * 1000);
  },

  async stopPlay(): Promise<void> {
    recorder.removePlayBackListener();
    await recorder.stopPlayer().catch(() => {});
  },
};
