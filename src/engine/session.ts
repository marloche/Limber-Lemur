import type { SessionEntry } from '../types';
import type { PlanItem, Step } from './plan';

/*
 * The session player as a pure reducer. Every action carries `now` (ms since epoch); nothing here reads the clock.
 *
 * Timing comes from timestamps, never from counting ticks:
 *   running timed step: remaining = endsAt - now
 *   paused timed step:  remaining = remainingMs (frozen)
 * A tick only asks "has endsAt passed?". When the phone was locked for minutes, one tick walks through every step
 * that should have ended, starting each one at the previous one's endsAt, so nothing drifts. It stops at a reps
 * step, which waits for a tap.
 */

export type Status = 'ready' | 'running' | 'paused' | 'finished';

export interface SessionState {
  v: 1;
  steps: Step[];
  index: number;
  status: Status;
  /** Running timed step: when it ends. */
  endsAt: number | null;
  /** Paused timed step: what was left. */
  remainingMs: number | null;
  /** Length of the current timed step, including any +15 s. */
  stepMs: number;
  /** When the current step began (from the previous step's end while catching up). */
  stepStartedAt: number | null;
  startedAt: number | null;
  pausedAt: number | null;
  /** Total paused time, so the logged duration is active time. */
  pausedMs: number;
  finishedAt: number | null;
  /** Actual reps or seconds per work step; null = not reached. */
  results: (number | null)[];
}

export type Action =
  | { type: 'start'; now: number }
  | { type: 'tick'; now: number }
  /** Reps: did the target. Hold: stop early, keep the time done. Rest/lead/switch: move on. */
  | { type: 'done'; now: number }
  /** Reps: record 0. Hold: keep the time done. Rest/lead/switch: move on. */
  | { type: 'skip'; now: number }
  /** To the previous work step (from a rest: redo the set just done). */
  | { type: 'back'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'addTime'; now: number; sec: number }
  /** End now; what's done so far is kept. */
  | { type: 'finish'; now: number };

export function createSession(steps: Step[]): SessionState {
  return {
    v: 1,
    steps,
    index: 0,
    status: 'ready',
    endsAt: null,
    remainingMs: null,
    stepMs: 0,
    stepStartedAt: null,
    startedAt: null,
    pausedAt: null,
    pausedMs: 0,
    finishedAt: null,
    results: steps.map(() => null),
  };
}

/** Seconds a step lasts, or null for a reps step (it waits for a tap). */
export function stepSec(step: Step): number | null {
  if (step.type === 'work') return step.kind === 'hold' ? step.target : null;
  return step.sec;
}

export function currentStep(st: SessionState): Step | undefined {
  return st.steps[st.index];
}

/** Ms left in the current timed step, or null when it isn't timed. */
export function remainingMs(st: SessionState, now: number): number | null {
  if (st.status === 'running' && st.endsAt !== null) return Math.max(0, st.endsAt - now);
  if (st.status === 'paused' && st.remainingMs !== null) return st.remainingMs;
  return null;
}

/** Active (unpaused) time since start. */
export function activeMs(st: SessionState, now: number): number {
  if (st.startedAt === null) return 0;
  const end = st.finishedAt ?? now;
  const pausing = st.status === 'paused' && st.pausedAt !== null ? end - st.pausedAt : 0;
  return Math.max(0, end - st.startedAt - st.pausedMs - pausing);
}

/** The next work step after `from`, for the "next up" preview. */
export function nextWorkIndex(st: SessionState, from = st.index): number {
  for (let i = from + 1; i < st.steps.length; i++) if (st.steps[i].type === 'work') return i;
  return -1;
}

function enter(st: SessionState, index: number, at: number): SessionState {
  if (index >= st.steps.length) {
    const pausedMs = st.status === 'paused' && st.pausedAt !== null ? st.pausedMs + (at - st.pausedAt) : st.pausedMs;
    return {
      ...st,
      index: st.steps.length - 1,
      status: 'finished',
      endsAt: null,
      remainingMs: null,
      pausedAt: null,
      pausedMs,
      finishedAt: at,
    };
  }
  const sec = stepSec(st.steps[index]);
  const ms = sec === null ? 0 : sec * 1000;
  const paused = st.status === 'paused';
  return {
    ...st,
    index,
    stepMs: ms,
    stepStartedAt: at,
    endsAt: sec === null || paused ? null : at + ms,
    remainingMs: sec !== null && paused ? ms : null,
  };
}

function record(st: SessionState, value: number): SessionState {
  const results = st.results.slice();
  results[st.index] = value;
  return { ...st, results };
}

/** Seconds of the current hold that are done. */
function heldSec(st: SessionState, now: number): number {
  const left = remainingMs(st, now) ?? 0;
  return Math.max(0, Math.round((st.stepMs - left) / 1000));
}

function catchUp(st: SessionState, now: number): SessionState {
  let s = st;
  while (s.status === 'running' && s.endsAt !== null && now >= s.endsAt) {
    const at = s.endsAt;
    if (s.steps[s.index].type === 'work') s = record(s, Math.round(s.stepMs / 1000));
    s = enter(s, s.index + 1, at);
  }
  return s;
}

const active = (st: SessionState) => st.status === 'running' || st.status === 'paused';

function leaveStep(st: SessionState, now: number, how: 'done' | 'skip'): SessionState {
  const step = st.steps[st.index];
  let s = st;
  if (step.type === 'work') {
    if (step.kind === 'reps') s = record(s, how === 'done' ? step.target : 0);
    else s = record(s, heldSec(s, now));
  }
  return enter(s, s.index + 1, now);
}

export function reduce(st: SessionState, a: Action): SessionState {
  switch (a.type) {
    case 'start':
      if (st.status !== 'ready' || st.steps.length === 0) return st;
      return enter({ ...st, status: 'running', startedAt: a.now }, 0, a.now);

    case 'tick':
      return catchUp(st, a.now);

    case 'done':
    case 'skip': {
      const s = catchUp(st, a.now);
      if (!active(s)) return s;
      return leaveStep(s, a.now, a.type);
    }

    case 'back': {
      const s = catchUp(st, a.now);
      if (!active(s)) return s;
      let target = -1;
      for (let i = s.index - 1; i >= 0; i--) {
        if (s.steps[i].type === 'work') {
          target = i;
          break;
        }
      }
      if (target === -1) target = s.index; // nothing before: restart this step
      const results = s.results.map((r, i) => (i >= target ? null : r));
      return enter({ ...s, results }, target, a.now);
    }

    case 'pause': {
      const s = catchUp(st, a.now);
      if (s.status !== 'running') return s;
      return {
        ...s,
        status: 'paused',
        remainingMs: s.endsAt === null ? null : Math.max(0, s.endsAt - a.now),
        endsAt: null,
        pausedAt: a.now,
      };
    }

    case 'resume': {
      if (st.status !== 'paused') return st;
      return {
        ...st,
        status: 'running',
        endsAt: st.remainingMs === null ? null : a.now + st.remainingMs,
        remainingMs: null,
        pausedMs: st.pausedMs + (st.pausedAt === null ? 0 : a.now - st.pausedAt),
        pausedAt: null,
      };
    }

    case 'addTime': {
      const s = catchUp(st, a.now);
      const ms = a.sec * 1000;
      if (s.status === 'running' && s.endsAt !== null) return { ...s, endsAt: s.endsAt + ms, stepMs: s.stepMs + ms };
      if (s.status === 'paused' && s.remainingMs !== null)
        return { ...s, remainingMs: s.remainingMs + ms, stepMs: s.stepMs + ms };
      return s;
    }

    case 'finish': {
      const s = catchUp(st, a.now);
      if (!active(s)) return s;
      return enter(s, s.steps.length, a.now);
    }
  }
}

/** What was done, grouped by exercise, for the summary. Sets never reached are left out. */
export function toEntries(st: SessionState, items: PlanItem[]): SessionEntry[] {
  const entries: SessionEntry[] = items.map((it) => ({ exerciseId: it.exerciseId, name: it.name, kind: it.kind, sets: [] }));
  st.steps.forEach((step, i) => {
    const actual = st.results[i];
    if (step.type !== 'work' || actual === null) return;
    entries[step.item].sets.push({ target: step.target, actual, ...(step.side ? { side: step.side } : {}) });
  });
  return entries.filter((e) => e.sets.length > 0);
}
