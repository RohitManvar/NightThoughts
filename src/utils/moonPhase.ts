const SYNODIC_DAYS = 29.530588853;
/** A known new moon: 2000-01-06 18:14 UTC. */
const NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14);

export interface MoonPhase {
  /** 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter. */
  phase: number;
  name: string;
}

const NAMES = [
  'New moon',
  'Waxing crescent',
  'First quarter',
  'Waxing gibbous',
  'Full moon',
  'Waning gibbous',
  'Last quarter',
  'Waning crescent',
];

export function moonPhase(date: Date = new Date()): MoonPhase {
  const cycles = (date.getTime() - NEW_MOON_MS) / 86_400_000 / SYNODIC_DAYS;
  const phase = cycles - Math.floor(cycles);
  return { phase, name: NAMES[Math.round(phase * 8) % 8] };
}
