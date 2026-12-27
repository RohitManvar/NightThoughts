import { SAMPLE_TRANSCRIPTS } from './samples';

let next = 0;

export async function transcribeAudio() {
  await new Promise(r => setTimeout(r, 1800));
  const text = SAMPLE_TRANSCRIPTS[next++ % SAMPLE_TRANSCRIPTS.length];
  return { text, language: 'en' };
}
