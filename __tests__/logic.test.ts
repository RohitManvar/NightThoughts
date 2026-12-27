import dayjs from 'dayjs';
import { computeDigest } from '../src/services/digestService';
import { notesToMarkdown } from '../src/services/exportService';
import { detectTags, parseTags, tagsToString } from '../src/services/taggingService';
import { Note } from '../src/types';
import { cleanTranscript } from '../src/utils/cleanTranscript';
import { formatDuration } from '../src/utils/formatDuration';
import { moonPhase } from '../src/utils/moonPhase';
import { nightKey, nightLabel } from '../src/utils/night';
import { shiftTime } from '../src/utils/shiftTime';
import { decodeWaveform, encodeWaveform, levelFromDb } from '../src/utils/waveform';

let nextId = 1;
const note = (createdAt: string, extra: Partial<Note> = {}): Note => ({
  id: nextId++,
  title: '',
  transcript: 'words',
  audioPath: '',
  language: 'en',
  duration: 10,
  tags: '',
  createdAt,
  status: 'done',
  waveform: '',
  completed: 0,
  ...extra,
});

test('formatDuration handles fractions and long recordings', () => {
  expect(formatDuration(0)).toBe('0:00');
  expect(formatDuration(75.9)).toBe('1:15');
  expect(formatDuration(600)).toBe('10:00');
});

test('shiftTime wraps around midnight both ways', () => {
  expect(shiftTime('23:45', 15)).toBe('00:00');
  expect(shiftTime('00:00', -15)).toBe('23:45');
});

describe('nights', () => {
  test('after midnight still belongs to the evening before', () => {
    expect(nightKey('2026-03-05T02:30:00')).toBe('2026-03-04');
    expect(nightKey('2026-03-05T05:00:00')).toBe('2026-03-05');
  });

  test('labels', () => {
    const now = dayjs('2026-03-05T22:00:00');
    expect(nightLabel('2026-03-05T21:00:00', now)).toBe('Today');
    expect(nightLabel('2026-03-05T01:00:00', now)).toBe('Yesterday');
    expect(nightLabel('2026-03-01T22:00:00', now)).toBe('Sunday');
    expect(nightLabel('2025-12-31T22:00:00', now)).toBe('December 31, 2025');
  });
});

describe('computeDigest', () => {
  const now = dayjs('2026-03-05T22:00:00');

  test('keeps the streak alive before tonight has a thought', () => {
    const notes = [note('2026-03-04T23:00:00'), note('2026-03-04T01:00:00')];
    expect(computeDigest(notes, now).streak).toBe(2);
  });

  test('a missed night ends the streak', () => {
    expect(computeDigest([note('2026-03-03T23:00:00')], now).streak).toBe(0);
  });

  test('only counts the last seven nights', () => {
    const digest = computeDigest(
      [
        note('2026-03-05T21:00:00', { tags: 'todo,worry' }),
        note('2026-02-27T21:00:00'),
        note('2026-02-26T21:00:00', { tags: 'idea' }),
      ],
      now,
    );
    expect(digest.count).toBe(2);
    expect(digest.seconds).toBe(20);
    expect(digest.tagCounts).toEqual({ todo: 1, worry: 1, idea: 0 });
    expect(digest.nights.map(n => n.count)).toEqual([1, 0, 0, 0, 0, 0, 1]);
  });
});

describe('detectTags', () => {
  test.each([
    ['I need to call the dentist tomorrow', ['todo']],
    ['Don\u2019t forget the passport', ['todo']],
    ['I have an idea for a story about the moon', ['idea']],
    ['I can\u2019t sleep, I am so worried about the exam', ['worry']],
    ['कल बिजली का बिल जमा करना है', ['todo']],
    // Everyday sentences the old single-word rules used to mislabel.
    ['I read a good book on the train', []],
    ['The app store was in order', []],
    ['', []],
  ])('%s', (text, expected) => {
    expect(detectTags(text)).toEqual(expected);
  });

  test('round-trips and ignores unknown tags', () => {
    expect(tagsToString(['worry', 'todo'])).toBe('todo,worry');
    expect(parseTags('todo,nope,worry')).toEqual(['todo', 'worry']);
    expect(parseTags(null)).toEqual([]);
  });
});

test('cleanTranscript drops sounds Whisper describes', () => {
  expect(cleanTranscript('[BLANK_AUDIO]')).toBe('');
  expect(cleanTranscript('(water running)')).toBe('');
  expect(cleanTranscript('Call mum *sighs*  tomorrow')).toBe('Call mum tomorrow');
});

describe('waveform', () => {
  test('keeps peaks and always returns the requested bar count', () => {
    expect(encodeWaveform([0.1, 0.9, 0.2, 0.3], 2)).toBe('90,30');
    expect(encodeWaveform([0.5], 4)).toBe('50,50,50,50');
    expect(encodeWaveform([])).toBe('');
    expect(decodeWaveform('90,30,x')).toEqual([0.9, 0.3, 0]);
    expect(decodeWaveform('', 3)).toHaveLength(3);
  });

  test('levelFromDb stays within 0..1', () => {
    expect(levelFromDb(-160)).toBe(0);
    expect(levelFromDb(0)).toBe(1);
    expect(levelFromDb(undefined)).toBe(0);
  });
});

test('moonPhase matches known dates', () => {
  expect(moonPhase(new Date('2024-04-08T18:21:00Z')).name).toBe('New moon');
  expect(moonPhase(new Date('2025-03-14T06:55:00Z')).name).toBe('Full moon');
});

test('notesToMarkdown groups by night and shows to-dos as checkboxes', () => {
  const md = notesToMarkdown([
    note('2026-03-05T00:30:00', { transcript: 'Pay rent', tags: 'todo', completed: 1 }),
    note('2026-03-04T23:00:00', { transcript: '' }),
  ]);
  expect(md).toBe(
    [
      '# Night Thoughts',
      '',
      '## Wednesday, March 4, 2026',
      '',
      '- [x] Pay rent _(12:30 AM, To-do)_',
      '',
      '- Voice note, no transcript _(11:00 PM)_',
      '',
    ].join('\n'),
  );
});
