/** Speech-like loudness: bursts of syllables with pauses between phrases. */
export function sampleLevel(t: number, seed: number): number {
  const phrase = Math.max(0, Math.sin(t * 1.3 + seed) + 0.55);
  const syllable = 0.55 + 0.45 * Math.sin(t * 9.1 + seed * 3) * Math.sin(t * 5.3);
  return Math.min(1, phrase * syllable * 0.7);
}

export function sampleLevels(seconds: number, seed: number): number[] {
  return Array.from({ length: seconds * 10 }, (_, i) => sampleLevel(i / 10, seed));
}

/** What the demo "hears". The real app runs Whisper on your voice instead. */
export const SAMPLE_TRANSCRIPTS = [
  'I need to buy a birthday card for Meera, the funny kind, not the glitter kind.',
  'Maybe we could plant tomatoes on the balcony. That is an idea for spring.',
  'I’m nervous about tomorrow, but I have done harder things than this.',
];
