import * as db from '../src/database/db';
import {
  enqueueTranscription,
  resumePending,
} from '../src/services/transcriptionQueue';
import { transcribeAudio } from '../src/services/whisperService';

jest.mock('../src/database/db', () => ({
  getNote: jest.fn(async (id: number) => ({ id, audioPath: `${id}.m4a` })),
  getNotes: jest.fn(),
  saveTranscript: jest.fn(async () => {}),
  setNoteStatus: jest.fn(async () => {}),
}));
jest.mock('../src/services/whisperService', () => ({
  transcribeAudio: jest.fn(),
}));

const transcribe = transcribeAudio as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

test('runs one at a time, since Whisper rejects overlapping jobs', async () => {
  let active = 0;
  let most = 0;
  transcribe.mockImplementation(async () => {
    most = Math.max(most, ++active);
    await new Promise<void>(r => setTimeout(() => r(), 5));
    active--;
    return { text: 'hi', language: 'en' };
  });
  await Promise.all([1, 2, 3].map(enqueueTranscription));
  expect(most).toBe(1);
  expect(db.saveTranscript).toHaveBeenCalledTimes(3);
});

test('a failure is recorded and does not block the next note', async () => {
  transcribe
    .mockRejectedValueOnce(new Error('bad audio'))
    .mockResolvedValueOnce({ text: 'ok', language: 'en' });
  await Promise.all([4, 5].map(enqueueTranscription));
  expect(db.setNoteStatus).toHaveBeenCalledWith(4, 'failed');
  expect(db.saveTranscript).toHaveBeenCalledWith(5, 'ok', 'en');
});

test('picks up notes left pending by a killed app, oldest first', async () => {
  transcribe.mockResolvedValue({ text: 'ok', language: 'en' });
  (db.getNotes as jest.Mock).mockResolvedValue([{ id: 8 }, { id: 7 }]);
  await resumePending();
  await enqueueTranscription(8);
  expect(transcribe.mock.calls.map(c => c[0])).toEqual(['7.m4a', '8.m4a']);
});
