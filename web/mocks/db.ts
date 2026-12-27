// In-memory stand-in for src/database/db.ts, filled with sample thoughts.
import { notifyNotesChanged } from '../../src/services/noteEvents';
import { Tag, detectTags, tagsToString } from '../../src/services/taggingService';
import { Note, TranscriptStatus } from '../../src/types';
import type { NoteQuery } from '../../src/database/db';
import { encodeWaveform } from '../../src/utils/waveform';
import { sampleLevels } from './samples';

const settings = new Map<string, string>();
let nextId = 1;

/** daysAgo counts back from yesterday evening, so no sample is in the future. */
function sample(daysAgo: number, time: string, duration: number, transcript: string): Note {
  const at = new Date();
  // Before 5 AM the current "night" is still yesterday's.
  at.setHours(at.getHours() - 5);
  at.setDate(at.getDate() - 1 - daysAgo);
  const [h, m] = time.split(':').map(Number);
  at.setHours(h, m, 0, 0);
  if (h < 5) at.setDate(at.getDate() + 1);
  const id = nextId++;
  return {
    id,
    title: transcript.slice(0, 50),
    transcript,
    audioPath: 'demo',
    language: 'en',
    duration,
    tags: tagsToString(detectTags(transcript)),
    createdAt: at.toISOString(),
    status: 'done',
    waveform: encodeWaveform(sampleLevels(duration, id)),
    completed: 0,
  };
}

let notes: Note[] = [
  sample(0, '00:41', 14, 'Remember to email Priya the slides before the ten o’clock call.'),
  sample(0, '23:52', 27, 'What if the map only showed streets you’ve walked down? It would fill in slowly, like a memory.'),
  sample(0, '23:20', 9, 'I need to book the train home before Friday.'),
  sample(1, '23:08', 21, 'Dad sounded tired on the phone. I’m worried I don’t visit enough.'),
  sample(2, '01:15', 34, 'An idea for a story about a lighthouse keeper who has never seen a ship.'),
  sample(2, '22:47', 11, 'The rain tonight smells like my grandmother’s courtyard.'),
  sample(4, '23:33', 8, 'Pay the electricity bill. I must do it on Monday.'),
  sample(5, '22:58', 18, 'I keep replaying that meeting. I said what I meant. It was fine.'),
  sample(9, '23:12', 25, 'Learn one song on the harmonium properly, instead of ten songs badly.'),
];

const settle = async () => {};
const patch = async (id: number, changes: Partial<Note>) => {
  notes = notes.map(n => (n.id === id ? { ...n, ...changes } : n));
  notifyNotesChanged();
};

export const initDatabase = settle;

export async function createPendingNote(note: {
  audioPath: string;
  duration: number;
  waveform: string;
}): Promise<number> {
  const id = nextId++;
  notes = [
    {
      ...note,
      id,
      duration: Math.round(note.duration),
      title: 'Voice note',
      transcript: '',
      language: 'unknown',
      tags: '',
      createdAt: new Date().toISOString(),
      status: 'pending',
      completed: 0,
    },
    ...notes,
  ];
  notifyNotesChanged();
  return id;
}

export const saveTranscript = (id: number, transcript: string, language: string) =>
  patch(id, {
    transcript,
    language,
    title: transcript.slice(0, 50),
    tags: tagsToString(detectTags(transcript)),
    status: 'done',
  });
export const setNoteStatus = (id: number, status: TranscriptStatus) => patch(id, { status });
export const setNoteTags = (id: number, tags: Tag[]) => patch(id, { tags: tagsToString(tags) });
export const setNoteCompleted = (id: number, done: boolean) => patch(id, { completed: done ? 1 : 0 });
export const updateNoteTranscript = (note: Note, transcript: string) => patch(note.id, { transcript });

export async function getNote(id: number): Promise<Note | null> {
  return notes.find(n => n.id === id) ?? null;
}

export async function getNotes({ search, tag, status, limit }: NoteQuery = {}): Promise<Note[]> {
  return [...notes]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .filter(
      n =>
        (!search || n.transcript.toLowerCase().includes(search.toLowerCase())) &&
        (!tag || n.tags.split(',').includes(tag)) &&
        (!status || n.status === status),
    )
    .slice(0, limit);
}

export async function deleteNote(id: number): Promise<void> {
  notes = notes.filter(n => n.id !== id);
  notifyNotesChanged();
}

export async function getSetting(key: string): Promise<string | null> {
  return settings.get(key) ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  settings.set(key, value);
}
