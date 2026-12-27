import { NativeModules, Platform } from 'react-native';

const native =
  Platform.OS === 'android' ? NativeModules.NightThoughts : undefined;

/** Decodes a recording to a temporary 16 kHz mono WAV and returns its path. */
export async function decodeForWhisper(audioPath: string): Promise<string> {
  if (!native) throw new Error('Audio decoding is only available on Android');
  return native.decodeForWhisper(audioPath);
}

/** Keeps the screen on; Android mutes the mic soon after it turns off. */
export function setKeepAwake(enabled: boolean): void {
  native?.setKeepAwake(enabled);
}

/** Hands a locked phone back to its lock screen after a quick capture. */
export function endLockScreenSession(): void {
  native?.endLockScreenSession();
}

/** Opens the system "Save as" sheet. Resolves false if the user cancels. */
export async function saveTextFile(
  fileName: string,
  content: string,
): Promise<boolean> {
  if (!native) throw new Error('Saving files is only available on Android');
  return native.saveTextFile(fileName, content);
}
