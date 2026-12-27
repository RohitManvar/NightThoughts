import { useCallback, useEffect, useRef, useState } from 'react';
import { NoteQuery, getNote, getNotes } from '../database/db';
import { onNotesChanged } from '../services/noteEvents';
import { Note } from '../types';

function useLive<T>(load: () => Promise<T>): T | undefined {
  const [value, setValue] = useState<T>();
  const latest = useRef(0);

  useEffect(() => {
    let mounted = true;
    const refresh = () => {
      // Queries can finish out of order; only the newest one may win.
      const request = ++latest.current;
      load()
        .then(v => {
          if (mounted && request === latest.current) setValue(() => v);
        })
        .catch(e => console.warn('[NightThoughts] Query failed:', e));
    };
    refresh();
    const unsubscribe = onNotesChanged(refresh);
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [load]);

  return value;
}

/** Matching notes, kept up to date. undefined until the first load. */
export function useNotes({ search, tag }: NoteQuery = {}): Note[] | undefined {
  return useLive(useCallback(() => getNotes({ search, tag }), [search, tag]));
}

/** One note, kept up to date. null once it has been deleted. */
export function useNote(id: number | null): Note | null | undefined {
  return useLive(
    useCallback(async () => (id == null ? null : getNote(id)), [id]),
  );
}
