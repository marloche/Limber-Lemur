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

/** "Mon 21, 6:10 PM" */
export function dayTime(ms: number): string {
  const d = new Date(ms);
  return `${d.toLocaleDateString(undefined, { weekday: 'short' })} ${d.getDate()}, ${time(ms)}`;
}

/** "December", with the year when it isn't this one. */
export function monthName(ms: number, now = Date.now()): string {
  const sameYear = new Date(ms).getFullYear() === new Date(now).getFullYear();
  return new Date(ms).toLocaleDateString(undefined, { month: 'long', ...(sameYear ? {} : { year: 'numeric' }) });
}

/** Rest moves in 5 s steps up to 30 s, then in 15 s steps. */
export function nextRest(sec: number, dir: 1 | -1): number {
  const step = sec < 30 || (sec === 30 && dir < 0) ? 5 : 15;
  return Math.min(600, Math.max(0, sec + dir * step));
}
