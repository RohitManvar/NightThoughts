/**
 * Whisper describes non-speech in brackets, like "[BLANK_AUDIO]", "(water
 * running)" or "*sighs*". None of that is something the user said.
 */
export function cleanTranscript(text: string): string {
  return text
    .replace(/\[[^\]]*\]|\([^)]*\)|\*[^*]*\*|♪+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
