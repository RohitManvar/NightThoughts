import dayjs, { Dayjs } from 'dayjs';

/** A thought at 2 AM belongs to the night that started the evening before. */
const NIGHT_ENDS_AT_HOUR = 5;

export function nightOf(date: Dayjs | string): Dayjs {
  return dayjs(date).subtract(NIGHT_ENDS_AT_HOUR, 'hour').startOf('day');
}

export function nightKey(date: Dayjs | string): string {
  return nightOf(date).format('YYYY-MM-DD');
}

/** Heading for a group of thoughts: "Today", "Yesterday", "Tuesday", "March 4". */
export function nightLabel(date: Dayjs | string, now: Dayjs = dayjs()): string {
  const night = nightOf(date);
  const age = nightOf(now).diff(night, 'day');
  if (age <= 0) return 'Today';
  if (age === 1) return 'Yesterday';
  if (age < 7) return night.format('dddd');
  return night.format(night.year() === now.year() ? 'MMMM D' : 'MMMM D, YYYY');
}
