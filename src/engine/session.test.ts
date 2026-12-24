import { describe, expect, it } from 'vitest';
import { buildSteps, estimateSec, type PlanItem } from './plan';
import {
  activeMs,
  createSession,
  currentStep,
  reduce,
  remainingMs,
  toEntries,
  type Action,
  type SessionState,
} from './session';

const T0 = 1_700_000_000_000;
const s = (sec: number) => sec * 1000;

function item(p: Partial<PlanItem>): PlanItem {
  return {
    exerciseId: 'x',
    name: 'X',
    cue: '',
    category: 'core',
    kind: 'reps',
    sets: 1,
    target: 10,
    restSec: 0,
    perSide: false,
    ...p,
  };
}

const pushUps = item({ exerciseId: 'push-up', name: 'Push-up', kind: 'reps', sets: 2, target: 8, restSec: 30 });
const plank = item({ exerciseId: 'plank', name: 'Plank', kind: 'hold', sets: 2, target: 20, restSec: 10 });
const quad = item({ exerciseId: 'quad', name: 'Quad stretch', kind: 'hold', sets: 1, target: 30, restSec: 0, perSide: true });

function run(st: SessionState, ...actions: Action[]): SessionState {
  return actions.reduce(reduce, st);
}

function started(items: PlanItem[], lead = 5): SessionState {
  return reduce(createSession(buildSteps(items, { leadSec: lead })), { type: 'start', now: T0 });
}

describe('buildSteps', () => {
  it('puts a lead-in first, rests between sets, and no rest at the very end', () => {
    const types = buildSteps([pushUps, plank]).map((x) => x.type);
    expect(types).toEqual(['lead', 'work', 'rest', 'work', 'rest', 'work', 'rest', 'work']);
  });

  it('runs per-side left, switch, right', () => {
    const steps = buildSteps([quad]);
    expect(steps.map((x) => (x.type === 'work' ? `work-${x.side}` : x.type))).toEqual(['lead', 'work-L', 'switch', 'work-R']);
  });

  it('skips rest when rest is 0', () => {
    const steps = buildSteps([item({ sets: 3, restSec: 0 })], { leadSec: 0 });
    expect(steps.every((x) => x.type === 'work')).toBe(true);
  });

  it('estimates length (3 s per rep)', () => {
    expect(estimateSec([item({ sets: 1, target: 10 })], { leadSec: 0 })).toBe(30);
    expect(estimateSec([quad])).toBe(5 + 30 + 5 + 30);
  });
});

describe('reps sets', () => {
  it('waits for Done, records the target, then rests', () => {
    let st = started([pushUps]);
    st = reduce(st, { type: 'tick', now: T0 + s(5) }); // lead-in ends
    expect(currentStep(st)).toMatchObject({ type: 'work', kind: 'reps' });
    st = reduce(st, { type: 'tick', now: T0 + s(500) }); // no timer on a reps set
    expect(currentStep(st)).toMatchObject({ type: 'work', set: 1 });
    st = reduce(st, { type: 'done', now: T0 + s(500) });
    expect(currentStep(st)).toMatchObject({ type: 'rest', sec: 30 });
    expect(remainingMs(st, T0 + s(510))).toBe(s(20));
    expect(st.results[1]).toBe(8);
  });

  it('skip records 0 reps', () => {
    let st = started([pushUps]);
    st = run(st, { type: 'tick', now: T0 + s(5) }, { type: 'skip', now: T0 + s(6) });
    expect(st.results[1]).toBe(0);
  });
});

describe('timed holds', () => {
  it('counts down from timestamps and moves on by itself', () => {
    let st = started([plank]);
    st = reduce(st, { type: 'tick', now: T0 + s(5) });
    expect(currentStep(st)).toMatchObject({ type: 'work', kind: 'hold' });
    expect(remainingMs(st, T0 + s(12))).toBe(s(13));
    st = reduce(st, { type: 'tick', now: T0 + s(25) });
    expect(currentStep(st)).toMatchObject({ type: 'rest' });
    expect(st.results[1]).toBe(20);
    expect(st.stepStartedAt).toBe(T0 + s(25));
  });

  it('done early keeps the seconds held', () => {
    let st = started([plank]);
    st = run(st, { type: 'tick', now: T0 + s(5) }, { type: 'done', now: T0 + s(17) });
    expect(st.results[1]).toBe(12);
  });
});

describe('catching up after the phone was locked', () => {
  it('walks through every step that ended, chained from each end time, without drift', () => {
    let st = started([plank]); // lead 5, hold 20, rest 10, hold 20
    st = reduce(st, { type: 'tick', now: T0 + s(41) });
    // 5 + 20 + 10 = 35: second hold began at T0+35 exactly, not at T0+41
    expect(currentStep(st)).toMatchObject({ type: 'work', set: 2 });
    expect(st.stepStartedAt).toBe(T0 + s(35));
    expect(remainingMs(st, T0 + s(41))).toBe(s(14));
  });

  it('stops at a reps set', () => {
    let st = started([plank, pushUps]);
    st = reduce(st, { type: 'tick', now: T0 + s(3600) });
    expect(currentStep(st)).toMatchObject({ type: 'work', kind: 'reps', set: 1 });
    expect(st.status).toBe('running');
  });

  it('finishes when the last step was timed', () => {
    let st = started([quad]);
    st = reduce(st, { type: 'tick', now: T0 + s(999) });
    expect(st.status).toBe('finished');
    expect(st.finishedAt).toBe(T0 + s(70));
    expect(activeMs(st, T0 + s(999))).toBe(s(70));
  });
});

describe('per side', () => {
  it('runs left, a switch gap, then right, and logs both', () => {
    let st = started([quad]);
    st = reduce(st, { type: 'tick', now: T0 + s(5) });
    expect(currentStep(st)).toMatchObject({ type: 'work', side: 'L' });
    st = reduce(st, { type: 'tick', now: T0 + s(35) });
    expect(currentStep(st)).toMatchObject({ type: 'switch' });
    st = reduce(st, { type: 'tick', now: T0 + s(40) });
    expect(currentStep(st)).toMatchObject({ type: 'work', side: 'R' });
    st = reduce(st, { type: 'tick', now: T0 + s(70) });
    expect(toEntries(st, [quad])).toEqual([
      {
        exerciseId: 'quad',
        name: 'Quad stretch',
        kind: 'hold',
        sets: [
          { target: 30, actual: 30, side: 'L' },
          { target: 30, actual: 30, side: 'R' },
        ],
      },
    ]);
  });
});

describe('rest', () => {
  it('+15 s extends it', () => {
    let st = started([pushUps]);
    st = run(st, { type: 'tick', now: T0 + s(5) }, { type: 'done', now: T0 + s(20) }, { type: 'addTime', now: T0 + s(21), sec: 15 });
    expect(remainingMs(st, T0 + s(21))).toBe(s(44));
    st = reduce(st, { type: 'tick', now: T0 + s(64) });
    expect(currentStep(st)).toMatchObject({ type: 'rest' });
    st = reduce(st, { type: 'tick', now: T0 + s(65) });
    expect(currentStep(st)).toMatchObject({ type: 'work', set: 2 });
  });

  it('skip ends it now', () => {
    let st = started([pushUps]);
    st = run(st, { type: 'tick', now: T0 + s(5) }, { type: 'done', now: T0 + s(20) }, { type: 'skip', now: T0 + s(22) });
    expect(currentStep(st)).toMatchObject({ type: 'work', set: 2 });
  });
});

describe('pause and resume', () => {
  it('freezes the timer and leaves pauses out of the duration', () => {
    let st = started([plank]);
    st = run(st, { type: 'tick', now: T0 + s(5) }, { type: 'pause', now: T0 + s(10) });
    expect(st.status).toBe('paused');
    expect(remainingMs(st, T0 + s(100))).toBe(s(15));
    st = reduce(st, { type: 'tick', now: T0 + s(500) }); // nothing moves while paused
    expect(currentStep(st)).toMatchObject({ type: 'work', set: 1 });
    st = reduce(st, { type: 'resume', now: T0 + s(70) });
    expect(remainingMs(st, T0 + s(70))).toBe(s(15));
    expect(activeMs(st, T0 + s(70))).toBe(s(10));
    st = reduce(st, { type: 'tick', now: T0 + s(85) });
    expect(currentStep(st)).toMatchObject({ type: 'rest' });
    expect(st.results[1]).toBe(20);
  });

  it('skipping while paused enters the next step paused', () => {
    let st = started([plank]);
    st = run(st, { type: 'tick', now: T0 + s(5) }, { type: 'pause', now: T0 + s(10) }, { type: 'skip', now: T0 + s(11) });
    expect(st.status).toBe('paused');
    expect(currentStep(st)).toMatchObject({ type: 'rest' });
    expect(remainingMs(st, T0 + s(99))).toBe(s(10));
    expect(st.results[1]).toBe(5);
  });

  it('ignores resume when not paused and pause when not running', () => {
    const st = started([plank]);
    expect(reduce(st, { type: 'resume', now: T0 })).toBe(st);
    const fresh = createSession(buildSteps([plank]));
    expect(reduce(fresh, { type: 'pause', now: T0 })).toBe(fresh);
  });
});

describe('back', () => {
  it('from a rest goes back to redo the set just done, clearing its result', () => {
    let st = started([pushUps]);
    st = run(st, { type: 'tick', now: T0 + s(5) }, { type: 'done', now: T0 + s(20) }, { type: 'back', now: T0 + s(22) });
    expect(currentStep(st)).toMatchObject({ type: 'work', set: 1 });
    expect(st.results[1]).toBeNull();
  });

  it('from a work set goes to the previous work set', () => {
    let st = started([pushUps]);
    st = run(st, { type: 'tick', now: T0 + s(5) }, { type: 'done', now: T0 + s(20) }, { type: 'skip', now: T0 + s(21) });
    expect(currentStep(st)).toMatchObject({ type: 'work', set: 2 });
    st = reduce(st, { type: 'back', now: T0 + s(25) });
    expect(currentStep(st)).toMatchObject({ type: 'work', set: 1 });
  });

  it('at the first set restarts it', () => {
    let st = started([plank], 0);
    st = run(st, { type: 'tick', now: T0 + s(8) }, { type: 'back', now: T0 + s(8) });
    expect(st.index).toBe(0);
    expect(remainingMs(st, T0 + s(8))).toBe(s(20));
  });
});

describe('finish', () => {
  it('ending early keeps only what was reached', () => {
    let st = started([pushUps, plank]);
    st = run(st, { type: 'tick', now: T0 + s(5) }, { type: 'done', now: T0 + s(20) }, { type: 'finish', now: T0 + s(25) });
    expect(st.status).toBe('finished');
    const entries = toEntries(st, [pushUps, plank]);
    expect(entries).toHaveLength(1);
    expect(entries[0].sets).toEqual([{ target: 8, actual: 8 }]);
  });

  it('ignores actions once finished', () => {
    let st = started([quad]);
    st = reduce(st, { type: 'finish', now: T0 + s(1) });
    for (const type of ['done', 'skip', 'back', 'pause', 'tick'] as const) expect(reduce(st, { type, now: T0 + s(9) })).toBe(st);
  });
});

describe('resume after reload', () => {
  it('a saved state restored from JSON continues exactly as the original', () => {
    let st = started([plank, pushUps, quad]);
    st = run(st, { type: 'tick', now: T0 + s(5) }, { type: 'pause', now: T0 + s(9) }, { type: 'resume', now: T0 + s(30) });
    const restored: SessionState = JSON.parse(JSON.stringify(st));
    const later: Action[] = [{ type: 'tick', now: T0 + s(120) }, { type: 'done', now: T0 + s(130) }, { type: 'tick', now: T0 + s(400) }];
    expect(run(restored, ...later)).toEqual(run(st, ...later));
  });

  it('a running hold keeps counting through the reload gap', () => {
    let st = started([plank]);
    st = reduce(st, { type: 'tick', now: T0 + s(6) });
    const restored: SessionState = JSON.parse(JSON.stringify(st));
    // page reloaded 10 s later
    expect(remainingMs(reduce(restored, { type: 'tick', now: T0 + s(16) }), T0 + s(16))).toBe(s(9));
  });
});
