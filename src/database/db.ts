import { open } from '@op-engineering/op-sqlite';
import RNFS from 'react-native-fs';
import { Note, TranscriptStatus } from '../types';
import { Tag, detectTags, tagsToString } from '../services/taggingService';
import { notifyNotesChanged } from '../services/noteEvents';

const db = open({ name: 'nightthoughts.db' });

/** Columns added after v1, in the order they were introduced. */
const ADDED_COLUMNS: [string, string][] = [
  ['tags', "TEXT NOT NULL DEFAULT ''"],
  ['status', "TEXT NOT NULL DEFAULT 'done'"],
  ['waveform', "TEXT NOT NULL DEFAULT ''"],
  ['completed', 'INTEGER NOT NULL DEFAULT 0'],
];

async function addMissingColumns(): Promise<void> {
  const info = await db.execute('PRAGMA table_info(notes)');
  const existing = new Set((info.rows?._array ?? []).map(c => c.name));
  for (const [name, definition] of ADDED_COLUMNS) {
    if (!existing.has(name)) {
      await db.execute(`ALTER TABLE notes ADD COLUMN ${name} ${definition}`);
    }
  }
}

let initPromise: Promise<void> | null = null;

export function initDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await db.execute(
        `CREATE TABLE IF NOT EXISTS notes (
          id        INTEGER PRIMARY KEY AUTOINCREMENT,
          title     TEXT    NOT NULL,
          transcript TEXT   NOT NULL,
          audioPath TEXT    NOT NULL,
          language  TEXT    NOT NULL DEFAULT 'en',
          duration  INTEGER NOT NULL DEFAULT 0,
          createdAt TEXT    NOT NULL
        );`,
      );
      await addMissingColumns();
      await db.execute(
        `CREATE INDEX IF NOT EXISTS idx_notes_created
           ON notes(createdAt DESC)`,
      );
      await db.execute(
        `CREATE TABLE IF NOT EXISTS settings (
          key   TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );`,
      );
    })().catch(e => {
      // Don't cache a failed open; let the next call retry.
      initPromise = null;
      throw e;
    });
  }
  return initPromise;
}

/** Stores a recording straight away; the transcript follows via saveTranscript. */
export async function createPendingNote(note: {
  audioPath: string;
  duration: number;
  waveform: string;
}): Promise<number> {
  await initDatabase();
  const result = await db.execute(
    `INSERT INTO notes
       (title, transcript, audioPath, language, duration, tags, createdAt, status, waveform)
     VALUES ('Voice note', '', ?, 'unknown', ?, '', ?, 'pending', ?)`,
    [
      note.audioPath,
      Math.round(note.duration),
      new Date().toISOString(),
      note.waveform,
    ],
  );
  notifyNotesChanged();
  return result.insertId!;
}

export async function saveTranscript(
  id: number,
  transcript: string,
  language: string,
): Promise<void> {
  await initDatabase();
  await db.execute(
    `UPDATE notes SET transcript = ?, title = ?, tags = ?, language = ?, status = 'done'
     WHERE id = ?`,
    [
      transcript,
      titleFrom(transcript),
      tagsToString(detectTags(transcript)),
      language,
      id,
    ],
  );
  notifyNotesChanged();
}

export async function setNoteStatus(
  id: number,
  status: TranscriptStatus,
): Promise<void> {
  await initDatabase();
  await db.execute('UPDATE notes SET status = ? WHERE id = ?', [status, id]);
  notifyNotesChanged();
}

export async function setNoteTags(id: number, tags: Tag[]): Promise<void> {
  await initDatabase();
  await db.execute('UPDATE notes SET tags = ? WHERE id = ?', [
    tagsToString(tags),
    id,
  ]);
  notifyNotesChanged();
}

export async function setNoteCompleted(
  id: number,
  completed: boolean,
): Promise<void> {
  await initDatabase();
  await db.execute('UPDATE notes SET completed = ? WHERE id = ?', [
    completed ? 1 : 0,
    id,
  ]);
  notifyNotesChanged();
}

export async function getNote(id: number): Promise<Note | null> {
  await initDatabase();
  const result = await db.execute('SELECT * FROM notes WHERE id = ?', [id]);
  return (result.rows?._array?.[0] as Note | undefined) ?? null;
}

function titleFrom(transcript: string): string {
  return transcript.slice(0, 50) || 'Voice note';
}

export interface NoteQuery {
  /** Case-insensitive substring matched against the transcript. */
  search?: string;
  /** Restrict to notes carrying this tag. */
  tag?: string;
  status?: TranscriptStatus;
  /** Cap the number of rows returned (e.g. recent-notes list). */
  limit?: number;
}

export async function getNotes(query: NoteQuery = {}): Promise<Note[]> {
  await initDatabase();

  const where: string[] = [];
  const params: (string | number)[] = [];

  if (query.search) {
    where.push('transcript LIKE ? ESCAPE \'\\\'');
    // Escape LIKE wildcards so a literal % or _ in the search isn't a wildcard.
    const escaped = query.search.replace(/[\\%_]/g, c => `\\${c}`);
    params.push(`%${escaped}%`);
  }
  if (query.tag) {
    // tags is a comma-separated list; match the tag as a whole token.
    where.push("(',' || tags || ',') LIKE ?");
    params.push(`%,${query.tag},%`);
  }

  if (query.status) {
    where.push('status = ?');
    params.push(query.status);
  }

  let sql = 'SELECT * FROM notes';
  if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
  sql += ' ORDER BY createdAt DESC';
  if (query.limit != null) {
    sql += ' LIMIT ?';
    params.push(query.limit);
  }

  const result = await db.execute(sql, params);
  return (result.rows?._array ?? []) as Note[];
}

/** Saves the user's correction. Tags they picked by hand are left alone. */
export async function updateNoteTranscript(
  note: Note,
  transcript: string,
): Promise<void> {
  await initDatabase();
  const tagsAreAutomatic =
    note.tags === tagsToString(detectTags(note.transcript));
  await db.execute(
    'UPDATE notes SET transcript = ?, title = ?, tags = ?, status = \'done\' WHERE id = ?',
    [
      transcript,
      titleFrom(transcript),
      tagsAreAutomatic ? tagsToString(detectTags(transcript)) : note.tags,
      note.id,
    ],
  );
  notifyNotesChanged();
}

export async function deleteNote(id: number): Promise<void> {
  await initDatabase();
  // Remove the audio file first so deleting a note doesn't leak recordings.
  const result = await db.execute(
    'SELECT audioPath FROM notes WHERE id = ?',
    [id],
  );
  const audioPath = result.rows?._array?.[0]?.audioPath as string | undefined;
  if (audioPath) {
    try {
      if (await RNFS.exists(audioPath)) {
        await RNFS.unlink(audioPath);
      }
    } catch {
      // file already gone or unreadable — proceed with row deletion
    }
  }
  await db.execute('DELETE FROM notes WHERE id = ?', [id]);
  notifyNotesChanged();
}

export async function getSetting(key: string): Promise<string | null> {
  await initDatabase();
  const result = await db.execute(
    'SELECT value FROM settings WHERE key = ?',
    [key],
  );
  const row = result.rows?._array?.[0];
  return row ? (row.value as string) : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await initDatabase();
  await db.execute(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value],
  );
}
