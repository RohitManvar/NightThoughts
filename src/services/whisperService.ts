import { Platform } from 'react-native';
import { initWhisper } from 'whisper.rn';
import RNFS from 'react-native-fs';
import { getSetting } from '../database/db';
import { cleanTranscript } from '../utils/cleanTranscript';
import { LANGUAGE_KEY } from './languages';
import { decodeForWhisper } from './nativeBridge';

interface TranscribeResult {
  text: string;
  language: string;
}

const MODEL_FILE = 'ggml-tiny.bin';

type WhisperContext = Awaited<ReturnType<typeof initWhisper>>;

// Cache the in-flight promise, not just the resolved value, so concurrent
// first calls share a single initWhisper instead of loading the model twice.
let contextPromise: Promise<WhisperContext> | null = null;

function getContext(): Promise<WhisperContext> {
  if (!contextPromise) {
    contextPromise = (async () => {
      if (Platform.OS === 'android') {
        // Model ships inside the APK at android/app/src/main/assets/ggml-tiny.bin.
        // whisper.rn cannot read APK assets directly, so copy it to the app's
        // files directory on first run.
        const localPath = `${RNFS.DocumentDirectoryPath}/${MODEL_FILE}`;
        const exists = await RNFS.exists(localPath);
        if (!exists) {
          // Copy under another name first, so an interrupted copy is never
          // mistaken for the finished model.
          const partial = `${localPath}.partial`;
          await RNFS.unlink(partial).catch(() => {});
          await RNFS.copyFileAssets(MODEL_FILE, partial);
          await RNFS.moveFile(partial, localPath);
        }
        return initWhisper({ filePath: localPath });
      }
      return initWhisper({
        filePath: `${RNFS.MainBundlePath}/${MODEL_FILE}`,
      });
    })().catch(err => {
      // Don't cache a failed init — let the next call retry.
      contextPromise = null;
      throw err;
    });
  }
  return contextPromise;
}

export async function transcribeAudio(
  audioPath: string,
): Promise<TranscribeResult> {
  const ctx = await getContext();
  const language = (await getSetting(LANGUAGE_KEY)) ?? 'auto';

  // whisper.rn only reads 16 kHz mono WAV, so decode the .m4a first.
  const wavPath = await decodeForWhisper(audioPath);
  try {
    const { promise } = ctx.transcribe(wavPath, { language });
    const { segments } = await promise;
    return {
      text: cleanTranscript(segments.map(s => s.text.trim()).join(' ')),
      // This version of whisper.rn doesn't report which language it detected.
      language: language === 'auto' ? 'unknown' : language,
    };
  } finally {
    RNFS.unlink(wavPath).catch(() => {});
  }
}
