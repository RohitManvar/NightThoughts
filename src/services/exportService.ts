import dayjs from 'dayjs';
import { Note } from '../types';
import { nightKey, nightOf } from '../utils/night';
import { TAG_META, parseTags } from './taggingService';

/** Every thought as one Markdown document, newest night first. */
export function notesToMarkdown(notes: Note[]): string {
  const lines = ['# Night Thoughts'];
  let currentNight = '';
  for (const note of notes) {
    const night = nightKey(note.createdAt);
    if (night !== currentNight) {
      currentNight = night;
      lines.push('', `## ${nightOf(note.createdAt).format('dddd, MMMM D, YYYY')}`);
    }
    const tags = parseTags(note.tags);
    const box = tags.includes('todo') ? `[${note.completed ? 'x' : ' '}] ` : '';
    const labels = tags.map(t => TAG_META[t].label).join(', ');
    const meta = [dayjs(note.createdAt).format('h:mm A'), labels]
      .filter(Boolean)
      .join(', ');
    const text = note.transcript.replace(/\s*\n\s*/g, ' ') || 'Voice note, no transcript';
    lines.push('', `- ${box}${text} _(${meta})_`);
  }
  return `${lines.join('\n')}\n`;
}
