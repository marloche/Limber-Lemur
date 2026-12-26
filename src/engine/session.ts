import type { SetLog } from '../types';
import type { Step, WorkStep } from './plan';

/*
 * A practice as a pure reducer. Every action carries `now` (ms since epoch); nothing here reads the clock.
 *
 * Timing comes from timestamps, never from counting ticks:
 *   timed step:  left = endsAt - now     (paused: remainingMs, frozen)
 *   hold:        up   = now - upSince    (paused: upMs, frozen)
 * A tick only asks "has endsAt passed?". When the phone was locked for minutes, one tick walks through every step
 * that should have ended, starting each one at the previous one's endsAt, so nothing drifts. It stops at a set:
 * reps wait for a tap, and a hold never starts behind my back.
 */

export type Status = 'running' | 'paused' | 'finished';

export interface SessionState {
  v: 2;
  steps: Step[];
  index: number;
  status: Status;
  /** Running timed step: when it ends. */
  endsAt: number | null;
  /** Paused timed step: what was left. */
  remainingMs: number | null;
  /** Length of the current timed step, including any +15 s. */
  stepMs: number;
  /** Running hold: when it began, moved later by every pause. */
  upSince: number | null;
  /** Paused hold: how long it was up. */
  upMs: number | null;
  /** When the current step began (from the previous step's end while catching up). */
  stepStartedAt: number;
  startedAt: number;
  pausedAt: number | null;
  /** Total paused time, so the logged duration is active time. */
  pausedMs: number;
  finishedAt: number | null;
  /** Actual reps or seconds per work step; null = not reached. */
  results: (number | null)[];
}

export type Action =
  | { type: 'tick'; now: number }
  /** Reps: did the goal. Hold: I'm down, keep the time. Anything else: move on. */
  | { type: 'done'; now: number }
  /** Reps: record 0. Hold: keep the time. Getting into position: record 0 for the hold that follows. Anything else: move on. */
  | { type: 'skip'; now: number }
  /** Past the rest of the warm-up, or the rest of the stretches. */
  | { type: 'skipAll'; now: number }
  /** To the previous set, warm-up or stretch (from a rest: redo the set just done). */
  | { type: 'back'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'addTime'; now: number; sec: number }
  /** Correct the set just done. */
  | { type: 'fix'; now: number; value: number }
  /** End now. What's done so far is kept, and so is a hold in progress. */
  | { type: 'finish'; now: number };

/** A lead-in that ended longer ago than this starts over instead of rolling into the hold. */
const LATE_MS = 2000;

export const isHold = (step: Step): boolean => step.type === 'work' && step.kind === 'hold';

export const currentStep = (st: SessionState): Step => st.steps[st.index];

/** Ms left in the current timed step, or null when it isn't timed. */
export function remainingMs(st: SessionState, now: number): number | null {
  if (st.status === 'running' && st.endsAt !== null) return Math.max(0, st.endsAt - now);
  return st.status === 'paused' ? st.remainingMs : null;
}

/** Ms the current hold has been up, or null when it isn't a hold. */
export function upMs(st: SessionState, now: number): number | null {
  if (st.status === 'running' && st.upSince !== null) return Math.max(0, now - st.upSince);
  return st.status === 'paused' ? st.upMs : null;
}

/** Active (unpaused) time since the start. */
export function activeMs(st: SessionState, now: number): number {
  const end = st.finishedAt ?? now;
  const pausing = st.pausedAt !== null ? end - st.pausedAt : 0;
  return Math.max(0, end - st.startedAt - st.pausedMs - pausing);
}

/** The set being done, or else the next one. null once only stretches are left. */
export function comingSet(st: SessionState, from = st.index): WorkStep | null {
  for (let i = from; i < st.steps.length; i++) {
    const s = st.steps[i];
    if (s.type === 'work') return s;
  }
  return null;
}

/** Index of the set just done, or -1. */
export function lastSetIndex(st: SessionState): number {
  let i = st.index - 1;
  while (i >= 0 && st.results[i] === null) i--;
  return i;
}

export function startSession(steps: Step[], now: number): SessionState {
  const st: SessionState = {
    v: 2,
    steps,
    index: 0,
    status: 'running',
    endsAt: null,
    remainingMs: null,
    stepMs: 0,
    upSince: null,
    upMs: null,
    stepStartedAt: now,
    startedAt: now,
    pausedAt: null,
    pausedMs: 0,
    finishedAt: null,
    results: steps.map(() => null),
  };
  return enter(st, 0, now);
}

function enter(st: SessionState, index: number, at: number): SessionState {
  const next: SessionState = { ...st, index, stepStartedAt: at, stepMs: 0, endsAt: null, remainingMs: null, upSince: null, upMs: null };
  if (index >= st.steps.length) {
    const pausedMs = st.pausedMs + (st.pausedAt === null ? 0 : at - st.pausedAt);
    return { ...next, index: st.steps.length - 1, status: 'finished', pausedAt: null, pausedMs, finishedAt: at };
  }
  const step = st.steps[index];
  const paused = st.status === 'paused';
  if (step.type === 'work') {
    if (step.kind === 'hold') return paused ? { ...next, upMs: 0 } : { ...next, upSince: at };
    return next;
  }
  const stepMs = step.sec * 1000;
  return paused ? { ...next, stepMs, remainingMs: stepMs } : { ...next, stepMs, endsAt: at + stepMs };
}

function record(st: SessionState, index: number, value: number): SessionState {
  const results = st.results.slice();
  results[index] = value;
  return { ...st, results };
}

const heldSec = (st: SessionState, now: number) => Math.floor((upMs(st, now) ?? 0) / 1000);

function catchUp(st: SessionState, now: number): SessionState {
  let s = st;
  while (s.status === 'running' && s.endsAt !== null && now >= s.endsAt) {
    if (currentStep(s).type === 'lead' && now - s.endsAt > LATE_MS) return enter(s, s.index, now);
    s = enter(s, s.index + 1, s.endsAt);
  }
  return s;
}

function leaveStep(st: SessionState, now: number, how: 'done' | 'skip'): SessionState {
  const step = currentStep(st);
  if (step.type === 'lead' && how === 'skip') return enter(record(st, st.index + 1, 0), st.index + 2, now);
  if (step.type !== 'work') return enter(st, st.index + 1, now);
  const value = step.kind === 'hold' ? heldSec(st, now) : how === 'done' ? step.goal : 0;
  return enter(record(st, st.index, value), st.index + 1, now);
}

/** Where "back" goes: never to a rest, and to the lead-in when the set is a hold. */
function backIndex(st: SessionState): number {
  const withLead = (i: number) => (i > 0 && st.steps[i - 1].type === 'lead' ? i - 1 : i);
  for (let i = st.index - 1; i >= 0; i--) {
    const { type } = st.steps[i];
    if (type !== 'rest' && type !== 'lead') return withLead(i);
  }
  return withLead(st.index); // nothing before: start this one again
}

export function reduce(st: SessionState, a: Action): SessionState {
  if (st.status === 'finished') return st;
  if (a.type === 'resume') {
    if (st.status !== 'paused') return st;
    return {
      ...st,
      status: 'running',
      endsAt: st.remainingMs === null ? null : a.now + st.remainingMs,
      remainingMs: null,
      upSince: st.upMs === null ? null : a.now - st.upMs,
      upMs: null,
      pausedMs: st.pausedMs + (st.pausedAt === null ? 0 : a.now - st.pausedAt),
      pausedAt: null,
    };
  }

  const s = catchUp(st, a.now);
  if (s.status === 'finished') return s;
  switch (a.type) {
    case 'tick':
      return s;

    case 'done':
    case 'skip':
      return leaveStep(s, a.now, a.type);

    case 'skipAll': {
      const { type } = currentStep(s);
      if (type !== 'warm' && type !== 'cool') return s;
      let i = s.index;
      while (i < s.steps.length && s.steps[i].type === type) i++;
      return enter(s, i, a.now);
    }

    case 'back': {
      const to = backIndex(s);
      return enter({ ...s, results: s.results.map((r, i) => (i >= to ? null : r)) }, to, a.now);
    }

    case 'pause':
      if (s.status !== 'running') return s;
      return { ...s, status: 'paused', remainingMs: remainingMs(s, a.now), endsAt: null, upMs: upMs(s, a.now), upSince: null, pausedAt: a.now };

    case 'addTime': {
      const ms = a.sec * 1000;
      if (s.endsAt !== null) return { ...s, endsAt: s.endsAt + ms, stepMs: s.stepMs + ms };
      if (s.remainingMs !== null) return { ...s, remainingMs: s.remainingMs + ms, stepMs: s.stepMs + ms };
      return s;
    }

    case 'fix': {
      const i = lastSetIndex(s);
      return i < 0 ? s : record(s, i, Math.min(9999, Math.max(0, Math.round(a.value))));
    }

    case 'finish': {
      const held = isHold(currentStep(s)) ? heldSec(s, a.now) : 0;
      return enter(held > 0 ? record(s, s.index, held) : s, s.steps.length, a.now);
    }
  }
}

/** The sets done so far, in order. Sets never reached are left out. */
export function toSets(st: SessionState): SetLog[] {
  return st.steps.flatMap((step, i) => {
    const actual = st.results[i];
    if (step.type !== 'work' || actual === null) return [];
    return [{ target: step.goal, actual, ...(step.side ? { side: step.side } : {}) }];
  });
}
