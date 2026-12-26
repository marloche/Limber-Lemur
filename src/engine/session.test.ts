import { describe, expect, it } from 'vitest';
import type { Move, Rung } from '../content/skills';
import { buildSteps, LEAD_SEC, SIDE_REST_SEC, type Plan } from './plan';
import { activeMs, comingSet, currentStep, reduce, remainingMs, startSession, toSets, upMs, type Action, type SessionState } from './session';

const T0 = 1_700_000_000_000;
const at = (sec: number) => T0 + sec * 1000;
const s = (sec: number) => sec * 1000;

const move = (name: string, sec: number): Move => ({ name, pose: 'sit', sec, cue: '' });
const reps: Rung = { id: 'r', pose: 'sit', name: 'Pull-up', kind: 'reps', sets: 2, goal: 8, cue: '' };
const hold: Rung = { id: 'h', pose: 'sit', name: 'Dead hang', kind: 'hold', sets: 2, goal: 20, cue: '' };
const plan = (rung: Rung, p: Partial<Plan> = {}): Plan => ({ skillId: 'x', rung, restSec: 60, warm: [], cool: [], ...p });
const start = (p: Plan) => startSession(buildSteps(p), T0);
const run = (st: SessionState, ...actions: Action[]) => actions.reduce(reduce, st);
const types = (p: Plan) => buildSteps(p).map((x) => (x.type === 'work' && x.side ? `work-${x.side}` : x.type));

describe('buildSteps', () => {
  it('puts rests between sets only, warm-up before and stretches after', () => {
    expect(types(plan(reps, { warm: [move('a', 30), move('b', 20)], cool: [move('c', 30)] }))).toEqual(['warm', 'warm', 'work', 'rest', 'work', 'cool']);
  });
  it('gives every hold time to get into position', () => {
    expect(types(plan(hold))).toEqual(['lead', 'work', 'rest', 'lead', 'work']);
  });
  it('runs left then right, with a shorter rest between the sides', () => {
    const p = plan({ ...reps, each: 'leg' });
    expect(types(p)).toEqual(['work-L', 'rest', 'work-R', 'rest', 'work-L', 'rest', 'work-R']);
    expect(buildSteps(p).flatMap((x) => (x.type === 'rest' ? [x.sec] : []))).toEqual([SIDE_REST_SEC, 60, SIDE_REST_SEC]);
    expect(buildSteps({ ...p, restSec: 10 }).flatMap((x) => (x.type === 'rest' ? [x.sec] : []))).toEqual([10, 10, 10]);
  });
  it('leaves rests out when rest is 0', () => {
    expect(types(plan(hold, { restSec: 0 }))).toEqual(['lead', 'work', 'lead', 'work']);
  });
});

describe('reps', () => {
  it('waits for a tap however long it takes, records the goal, then rests', () => {
    let st = start(plan(reps));
    st = reduce(st, { type: 'tick', now: at(500) });
    expect(currentStep(st)).toMatchObject({ type: 'work', set: 1 });
    st = reduce(st, { type: 'done', now: at(500) });
    expect(currentStep(st).type).toBe('rest');
    expect(remainingMs(st, at(510))).toBe(s(50));
    expect(toSets(st)).toEqual([{ target: 8, actual: 8 }]);
  });
  it('skip records 0', () => {
    expect(toSets(run(start(plan(reps)), { type: 'skip', now: at(3) }))).toEqual([{ target: 8, actual: 0 }]);
  });
});

describe('holds count up', () => {
  const up = reduce(start(plan(hold)), { type: 'tick', now: at(LEAD_SEC) });

  it('starts by itself after the lead-in and keeps going past the goal', () => {
    expect(currentStep(up)).toMatchObject({ type: 'work', kind: 'hold' });
    expect(upMs(up, at(LEAD_SEC + 12))).toBe(s(12));
    const past = reduce(up, { type: 'tick', now: at(LEAD_SEC + 33) });
    expect(currentStep(past)).toMatchObject({ type: 'work', set: 1 });
    expect(upMs(past, at(LEAD_SEC + 33))).toBe(s(33));
  });
  it('coming down records whole seconds, over or under the goal', () => {
    for (const [sec, want] of [[33.9, 33], [7.2, 7]]) {
      const st = reduce(up, { type: 'done', now: at(LEAD_SEC + sec) });
      expect(toSets(st)).toEqual([{ target: 20, actual: want }]);
      expect(currentStep(st).type).toBe('rest');
    }
  });
  it('skipping while getting into position leaves that hold at 0', () => {
    const st = reduce(start(plan(hold)), { type: 'skip', now: at(2) });
    expect(currentStep(st).type).toBe('rest');
    expect(toSets(st)).toEqual([{ target: 20, actual: 0 }]);
    const end = reduce(start(plan({ ...hold, sets: 1 })), { type: 'skip', now: at(2) });
    expect(end.status).toBe('finished');
  });
  it('skip keeps the time too', () => {
    expect(toSets(reduce(up, { type: 'skip', now: at(LEAD_SEC + 9) }))[0].actual).toBe(9);
  });
  it('pausing freezes the count', () => {
    let st = run(up, { type: 'pause', now: at(LEAD_SEC + 10) });
    expect(upMs(st, at(900))).toBe(s(10));
    st = reduce(st, { type: 'resume', now: at(100) });
    expect(upMs(st, at(103))).toBe(s(13));
    expect(toSets(reduce(st, { type: 'done', now: at(104) }))[0].actual).toBe(14);
  });
});

describe('catching up after the phone was locked', () => {
  it('walks through every timed step from each end time, without drift', () => {
    const st = reduce(start(plan(reps, { warm: [move('a', 30), move('b', 20), move('c', 40)] })), { type: 'tick', now: at(57) });
    expect(currentStep(st)).toMatchObject({ type: 'warm', i: 2 });
    expect(st.stepStartedAt).toBe(at(50));
    expect(remainingMs(st, at(57))).toBe(s(33));
  });
  it('stops at a reps set', () => {
    const st = reduce(start(plan(reps, { warm: [move('a', 30)] })), { type: 'tick', now: at(3600) });
    expect(currentStep(st)).toMatchObject({ type: 'work', set: 1 });
  });
  it('never starts a hold behind my back: it gives a fresh lead-in instead', () => {
    let st = reduce(start(plan(hold)), { type: 'tick', now: at(300) });
    expect(currentStep(st).type).toBe('lead');
    expect(remainingMs(st, at(300))).toBe(s(LEAD_SEC));
    st = reduce(st, { type: 'tick', now: at(300 + LEAD_SEC) + 200 }); // a normal, slightly late tick rolls into the hold
    expect(upMs(st, at(300 + LEAD_SEC) + 200)).toBe(200);
  });
  it('finishes at the right time when only stretches were left', () => {
    let st = start(plan({ ...reps, sets: 1 }, { cool: [move('a', 30), move('b', 30)] }));
    st = run(st, { type: 'done', now: at(40) }, { type: 'tick', now: at(999) });
    expect(st.status).toBe('finished');
    expect(st.finishedAt).toBe(at(100));
    expect(activeMs(st, at(2000))).toBe(s(100));
  });
});

describe('one side at a time', () => {
  it('logs both sides', () => {
    let st = start(plan({ ...reps, each: 'arm', sets: 1 }));
    st = run(st, { type: 'done', now: at(20) });
    expect(comingSet(st)).toMatchObject({ side: 'R', set: 1 });
    st = run(st, { type: 'skip', now: at(25) }, { type: 'done', now: at(50) });
    expect(st.status).toBe('finished');
    expect(toSets(st)).toEqual([
      { target: 8, actual: 8, side: 'L' },
      { target: 8, actual: 8, side: 'R' },
    ]);
  });
});

describe('rest', () => {
  const resting = reduce(start(plan(reps)), { type: 'done', now: at(20) });
  it('+15 s extends it, skip ends it', () => {
    const more = reduce(resting, { type: 'addTime', now: at(21), sec: 15 });
    expect(remainingMs(more, at(21))).toBe(s(74));
    expect(currentStep(reduce(more, { type: 'skip', now: at(30) }))).toMatchObject({ type: 'work', set: 2 });
  });
  it('can correct the set just done, never below 0', () => {
    expect(toSets(reduce(resting, { type: 'fix', now: at(22), value: 6 }))[0].actual).toBe(6);
    expect(toSets(reduce(resting, { type: 'fix', now: at(22), value: -1 }))[0].actual).toBe(0);
    const fresh = start(plan(reps));
    expect(reduce(fresh, { type: 'fix', now: at(1), value: 5 })).toBe(fresh);
  });
});

describe('pause and resume', () => {
  it('freezes a timed step and leaves pauses out of the duration', () => {
    let st = start(plan(reps, { warm: [move('a', 30)] }));
    st = run(st, { type: 'pause', now: at(10) }, { type: 'tick', now: at(500) });
    expect(remainingMs(st, at(500))).toBe(s(20));
    expect(activeMs(st, at(500))).toBe(s(10));
    st = reduce(st, { type: 'resume', now: at(70) });
    expect(activeMs(st, at(80))).toBe(s(20));
    expect(currentStep(reduce(st, { type: 'tick', now: at(90) })).type).toBe('work');
  });
  it('moving on while paused stays paused', () => {
    let st = run(start(plan(hold)), { type: 'pause', now: at(2) }, { type: 'done', now: at(3) });
    expect(st.status).toBe('paused');
    expect(upMs(st, at(99))).toBe(0);
    st = run(st, { type: 'skip', now: at(4) });
    expect(remainingMs(st, at(99))).toBe(s(60));
  });
  it('ignores resume when running and pause when paused', () => {
    const st = start(plan(reps));
    expect(reduce(st, { type: 'resume', now: at(1) })).toBe(st);
    const paused = reduce(st, { type: 'pause', now: at(1) });
    expect(reduce(paused, { type: 'pause', now: at(9) })).toBe(paused);
  });
});

describe('back and skip all', () => {
  const p = plan(hold, { warm: [move('a', 30), move('b', 30)], cool: [move('c', 30), move('d', 30)] });

  it('skip all jumps past the warm-up, and past the stretches to the end', () => {
    let st = reduce(start(p), { type: 'skipAll', now: at(3) });
    expect(currentStep(st)).toMatchObject({ type: 'lead', set: 1 });
    expect(reduce(st, { type: 'skipAll', now: at(4) })).toBe(st);
    for (let k = 0; k < 5; k++) st = reduce(st, { type: 'done', now: at(5 + k) });
    expect(currentStep(st)).toMatchObject({ type: 'cool', i: 0 });
    expect(reduce(st, { type: 'skipAll', now: at(20) }).status).toBe('finished');
  });
  it('back from a rest redoes the hold just done, lead-in first, and clears it', () => {
    let st = run(start(plan(hold)), { type: 'tick', now: at(5) }, { type: 'done', now: at(20) }, { type: 'back', now: at(22) });
    expect(currentStep(st)).toMatchObject({ type: 'lead', set: 1 });
    expect(toSets(st)).toEqual([]);
  });
  it('back from the first set goes to the last warm-up, and from the first step starts it again', () => {
    let st = reduce(start(p), { type: 'skipAll', now: at(3) });
    st = reduce(st, { type: 'back', now: at(5) });
    expect(currentStep(st)).toMatchObject({ type: 'warm', i: 1 });
    st = run(st, { type: 'back', now: at(6) }, { type: 'back', now: at(9) });
    expect(currentStep(st)).toMatchObject({ type: 'warm', i: 0 });
    expect(remainingMs(st, at(9))).toBe(s(30));
  });
});

describe('finish', () => {
  it('keeps what was reached, and a hold in progress', () => {
    let st = run(start(plan(reps)), { type: 'done', now: at(20) }, { type: 'finish', now: at(25) });
    expect(st.status).toBe('finished');
    expect(toSets(st)).toHaveLength(1);
    st = run(start(plan(hold)), { type: 'tick', now: at(5) }, { type: 'pause', now: at(16) }, { type: 'finish', now: at(40) });
    expect(toSets(st)).toEqual([{ target: 20, actual: 11 }]);
    expect(activeMs(st, at(99))).toBe(s(16));
  });
  it('logs nothing when no set was started', () => {
    expect(toSets(run(start(plan(hold)), { type: 'finish', now: at(2) }))).toEqual([]);
  });
  it('ignores everything once finished', () => {
    const st = run(start(plan(reps)), { type: 'finish', now: at(1) });
    for (const type of ['done', 'skip', 'skipAll', 'back', 'pause', 'resume', 'tick', 'finish'] as const) expect(reduce(st, { type, now: at(9) })).toBe(st);
  });
});

describe('resume after reload', () => {
  const copy = (st: SessionState): SessionState => JSON.parse(JSON.stringify(st));

  it('a restored practice continues exactly as the original', () => {
    const st = run(start(plan(hold, { warm: [move('a', 30)] })), { type: 'pause', now: at(9) }, { type: 'resume', now: at(30) });
    const later: Action[] = [{ type: 'tick', now: at(52) }, { type: 'tick', now: at(56) }, { type: 'done', now: at(80) }, { type: 'tick', now: at(400) }];
    expect(run(copy(st), ...later)).toEqual(run(st, ...later));
  });
  it('a hold keeps counting through the reload', () => {
    const st = copy(reduce(start(plan(hold)), { type: 'tick', now: at(6) }));
    expect(upMs(reduce(st, { type: 'tick', now: at(16) }), at(16))).toBe(s(11));
  });
});
