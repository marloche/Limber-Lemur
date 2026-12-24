/** 75 → "1:15" */
export function clock(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** 1290 → "22 min", 40 → "1 min" */
export function minutes(totalSec: number): string {
  return `${Math.max(1, Math.round(totalSec / 60))} min`;
}

/** "Tue 15 Dec" */
export function shortDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function time(ms: number): string {
  return new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** "12 reps" or "30 s" */
export function amount(kind: 'reps' | 'hold', n: number): string {
  return kind === 'reps' ? `${n} rep${n === 1 ? '' : 's'}` : `${n} s`;
}
