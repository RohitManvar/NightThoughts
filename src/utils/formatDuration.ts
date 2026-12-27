/** 75.4 -> "1:15" */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const s = (total % 60).toString().padStart(2, '0');
  return `${Math.floor(total / 60)}:${s}`;
}
