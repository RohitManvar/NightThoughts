import {
  getNote,
  getNotes,
  saveTranscript,
  setNoteStatus,
} from '../database/db';
import { transcribeAudio } from './whisperService';

// Whisper can only run one job at a time, so notes wait in line here. The
// audio is already saved, so losing the queue (app killed) loses nothing:
// resumePending() picks unfinished notes up on the next launch.
const queued = new Set<number>();
let chain: Promise<void> = Promise.resolve();

export function enqueueTranscription(noteId: number): Promise<void> {
  if (queued.has(noteId)) return chain;
  queued.add(noteId);
  chain = chain.then(() => run(noteId)).finally(() => queued.delete(noteId));
  return chain;
}

async function run(noteId: number): Promise<void> {
  try {
    const note = await getNote(noteId);
    if (!note) return; // deleted while waiting
    const { text, language } = await transcribeAudio(note.audioPath);
    await saveTranscript(noteId, text, language);
  } catch (e) {
    console.warn('[NightThoughts] Transcription failed:', e);
    await setNoteStatus(noteId, 'failed').catch(() => {});
  }
}

export async function retryTranscription(noteId: number): Promise<void> {
  await setNoteStatus(noteId, 'pending');
  await enqueueTranscription(noteId);
}

export async function resumePending(): Promise<void> {
  const pending = await getNotes({ status: 'pending' });
  pending.reverse().forEach(n => enqueueTranscription(n.id));
}
