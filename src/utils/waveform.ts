export const WAVEFORM_BARS = 44;

/** Recorder metering (dBFS, -160 to 0) to a 0..1 level tuned for quiet speech. */
export function levelFromDb(db: number | undefined): number {
  if (db == null || !Number.isFinite(db)) return 0;
  return Math.min(1, Math.max(0, (db + 50) / 42));
}

/** Reduces any number of 0..1 levels to a fixed set of peaks for storage. */
export function encodeWaveform(levels: number[], bars = WAVEFORM_BARS): string {
  if (levels.length === 0) return '';
  const peaks: number[] = [];
  for (let i = 0; i < bars; i++) {
    const start = Math.floor((i * levels.length) / bars);
    const end = Math.max(start + 1, Math.floor(((i + 1) * levels.length) / bars));
    peaks.push(Math.round(Math.max(...levels.slice(start, end)) * 100));
  }
  return peaks.join(',');
}

/** Peaks as 0..1. Notes without a stored waveform get a flat line. */
export function decodeWaveform(value: string, bars = WAVEFORM_BARS): number[] {
  if (!value) return new Array(bars).fill(0.12);
  return value.split(',').map(v => Math.min(1, Math.max(0, Number(v) / 100 || 0)));
}
