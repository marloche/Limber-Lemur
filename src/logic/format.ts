import type { Kind } from '../types';

/** 75 → "1:15" */
export function clock(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** "Tue 15 Dec" */
export function shortDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "Thu 24" */
export function dayOf(ms: number): string {
  const d = new Date(ms);
  return `${d.toLocaleDateString(undefined, { weekday: 'short' })} ${d.getDate()}`;
}

export function time(ms: number): string {
  return new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** "December", with the year when it isn't this one. */
export function monthName(ms: number, now = Date.now()): string {
  const sameYear = new Date(ms).getFullYear() === new Date(now).getFullYear();
  return new Date(ms).toLocaleDateString(undefined, { month: 'long', ...(sameYear ? {} : { year: 'numeric' }) });
}

/** "12 reps" or "30 s" */
export function amount(kind: Kind, n: number): string {
  return kind === 'reps' ? `${n} rep${n === 1 ? '' : 's'}` : `${n} s`;
}

/** "3 × 30 s", "3 × 6 each leg". The numbers never break across lines. */
export function goalText(r: { kind: Kind; sets: number; goal: number; each?: string }): string {
  return `${r.sets}\u00a0×\u00a0${r.goal}${r.kind === 'hold' ? '\u00a0s' : ''}${r.each ? ` each ${r.each}` : ''}`;
}

/** "Dec 20" */
export function day(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** "Pull-up" → "pull-up", for the middle of a sentence. "L-sit" stays. */
export const low = (name: string): string => name.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());

/** Keeps "Chest-to-bar" on one line: the browser may not break at these hyphens. */
export const nb = (text: string): string => text.replace(/-/g, '\u2011');

export const plural = (n: number, what: string): string => `${n} ${what}${n === 1 ? '' : 's'}`;

/** Rest moves in 5 s steps up to 30 s, then in 15 s steps. */
export function nextRest(sec: number, dir: 1 | -1): number {
  const step = sec < 30 || (sec === 30 && dir < 0) ? 5 : 15;
  return Math.min(600, Math.max(0, sec + dir * step));
}
