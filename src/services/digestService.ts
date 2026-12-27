import dayjs from 'dayjs';
import { Note } from '../types';
import { nightKey, nightOf } from '../utils/night';
import { Tag, parseTags } from './taggingService';

export interface NightCount {
  /** Short weekday label, e.g. 'Mon' */
  label: string;
  /** YYYY-MM-DD */
  date: string;
  count: number;
  isTonight: boolean;
}

export interface Digest {
  /** Thoughts captured in the last seven nights. */
  count: number;
  /** Seconds of audio captured in the last seven nights. */
  seconds: number;
  /** Consecutive nights with a thought, ending tonight or last night. */
  streak: number;
  /** The last seven nights, oldest first, so tonight is always last. */
  nights: NightCount[];
  tagCounts: Record<Tag, number>;
}

export function computeDigest(notes: Note[], now = dayjs()): Digest {
  const tonight = nightOf(now);
  const first = tonight.subtract(6, 'day');
  const countsByNight = new Map<string, number>();
  const tagCounts: Record<Tag, number> = { idea: 0, todo: 0, worry: 0 };
  let count = 0;
  let seconds = 0;

  for (const note of notes) {
    const key = nightKey(note.createdAt);
    countsByNight.set(key, (countsByNight.get(key) ?? 0) + 1);
    if (nightOf(note.createdAt).isBefore(first)) continue;
    count += 1;
    seconds += note.duration;
    for (const tag of parseTags(note.tags)) tagCounts[tag] += 1;
  }

  const nights = Array.from({ length: 7 }, (_, i) => {
    const d = first.add(i, 'day');
    const date = d.format('YYYY-MM-DD');
    return {
      label: d.format('ddd'),
      date,
      count: countsByNight.get(date) ?? 0,
      isTonight: i === 6,
    };
  });

  // An empty tonight doesn't break the streak (it isn't over yet), but an
  // empty last night does.
  const has = (d: dayjs.Dayjs) => countsByNight.has(d.format('YYYY-MM-DD'));
  let streak = 0;
  let cursor = has(tonight) ? tonight : tonight.subtract(1, 'day');
  while (has(cursor)) {
    streak += 1;
    cursor = cursor.subtract(1, 'day');
  }

  return { count, seconds, streak, nights, tagCounts };
}
