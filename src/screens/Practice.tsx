import { useCallback, useEffect, useRef, useState } from 'react';
import { MOVES, RUNGS, type Rung } from '../content/skills';
import { db, getPrefs, setPrefs, type ActiveRow } from '../db/db';
import { useLive } from '../db/useLive';
import type { Plan, Step } from '../engine/plan';
import { comingSet, currentStep, lastSetIndex, reduce, remainingMs, toSets, upMs, type Action, type SessionState } from '../engine/session';
import { clock, nb } from '../logic/format';
import { cancelScheduled, finishChime, scheduleCountdown, scheduleGoal, transitionBeep, unlockAudio } from '../player/audio';
import { buzz } from '../player/haptics';
import { useWakeLock } from '../player/wakeLock';
import { go } from '../router';
import type { Side } from '../types';
import { Icon } from '../ui/icons';
import { Foot, Lemur, Sheet, Stepper } from '../ui/parts';
import type { PoseId } from '../ui/poses';
import { Branch } from '../ui/wood';
import { Done } from './Done';

/** The practice in progress. Without one there is nothing to show here. */
export function Practice() {
  const [boot, setBoot] = useState<ActiveRow>();
  useEffect(() => {
    let left = false;
    void db.active.get('current').then((row) => {
      if (left) return;
      if (row) setBoot(row);
      else go('/');
    });
    return () => {
      left = true;
    };
  }, []);
  return boot ? <Run boot={boot} /> : null;
}

const sideName = (rung: Rung, side: Side) => `${side === 'L' ? 'Left' : 'Right'} ${rung.each}`;

interface Look {
  pose: PoseId;
  title: string;
  sub: string;
  side?: string;
  /** Under the number. */
  unit: string;
  cue?: string;
  main: string;
}

/** Everything a step puts on the screen, apart from the running number. */
function look(plan: Plan, step: Step, st: SessionState): Look {
  const { rung } = plan;
  // Looked up by name, because a practice that was open during an update has no pictures in its plan.
  if (step.type === 'warm' || step.type === 'cool') {
    const list = plan[step.type];
    const move = list[step.i];
    const last = step.type === 'cool' && step.i === list.length - 1;
    return {
      pose: MOVES.get(move.name)?.pose ?? 'sit',
      title: move.name,
      sub: `${step.type === 'warm' ? 'Warm-up' : 'Stretch'} ${step.i + 1} of ${list.length}`,
      unit: 'seconds left',
      cue: move.cue,
      main: last ? 'Finish' : 'Next',
    };
  }
  if (step.type === 'rest') {
    const next = comingSet(st)!;
    const other = next.side === 'R' && sideName(rung, 'R').toLowerCase();
    return { pose: 'sit', title: 'Rest', sub: other ? `Then the ${other}` : `Then set ${next.set} of ${rung.sets}`, unit: 'rest left', main: other ? `Start ${other}` : `Start set ${next.set}` };
  }
  const hold = step.type === 'work' && step.kind === 'hold';
  return {
    pose: RUNGS.get(rung.id)?.pose ?? 'sit',
    title: rung.name,
    sub: `Set ${step.set} of ${rung.sets}`,
    side: step.side && sideName(rung, step.side),
    unit: step.type === 'lead' ? 'get into position' : hold ? `goal ${rung.goal} s` : rung.goal === 1 ? 'rep' : 'reps',
    cue: rung.cue,
    main: step.type === 'lead' ? 'Start now' : hold ? "I'm down" : 'Done',
  };
}

function describe(plan: Plan, st: SessionState): string {
  if (st.status === 'finished') return 'Practice complete.';
  if (st.status === 'paused') return 'Paused.';
  const step = currentStep(st);
  const { title, sub, side, cue } = look(plan, step, st);
  const set = `${title}, ${sub.toLowerCase()}${side ? `, ${side.toLowerCase()}` : ''}`;
  switch (step.type) {
    case 'warm':
    case 'cool':
      return `${sub}: ${title}, ${step.sec} seconds. ${cue}`;
    case 'rest':
      return `Rest ${step.sec} seconds. ${sub}.`;
    case 'lead':
      return `${set}. Get into position.`;
    case 'work':
      return step.kind === 'hold' ? `Go. Goal ${step.goal} seconds. Tap I'm down when you come down.` : `${set}: ${step.goal} reps. Tap Done when finished.`;
  }
}

/** Beeps ahead: 3-2-1 before a timed step ends, or the moment a hold reaches its goal. */
function scheduleSounds(st: SessionState) {
  const step = currentStep(st);
  if (st.status === 'running' && st.endsAt !== null) scheduleCountdown(st.endsAt);
  else if (st.status === 'running' && st.upSince !== null && step.type === 'work') scheduleGoal(st.upSince + step.goal * 1000);
  else cancelScheduled();
}

type SimpleAction = Exclude<Action['type'], 'addTime' | 'fix'>;

function Run({ boot }: { boot: ActiveRow }) {
  const { plan } = boot;
  const { rung } = plan;
  // A restored practice catches up on whatever happened while the page was closed.
  const [st, setSt] = useState(() => reduce(boot.state, { type: 'tick', now: Date.now() }));
  const [now, setNow] = useState(() => Date.now());
  const [ending, setEnding] = useState(false);
  const pausedByEnd = useRef(false);
  const [announce, setAnnounce] = useState('');
  const prefs = useLive(() => getPrefs(), []);
  const stRef = useRef(st);

  const act = useCallback((make: (now: number) => Action) => {
    const a = make(Date.now());
    setNow(a.now);
    setSt((s) => reduce(s, a));
  }, []);
  const send = useCallback(
    (type: SimpleAction) => {
      unlockAudio();
      act((t) => ({ type, now: t }));
    },
    [act],
  );

  // Save every real change (ticks that change nothing return the same object), so a reload resumes here.
  useEffect(() => {
    stRef.current = st;
    void db.active.put({ ...boot, state: st });
  }, [st, boot]);

  // The clock only re-renders and asks "has endsAt passed?". Timing itself comes from timestamps.
  const running = st.status === 'running';
  useEffect(() => {
    if (!running) return;
    const tick = () => act((t) => ({ type: 'tick', now: t }));
    const id = setInterval(tick, 250);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        tick();
        scheduleSounds(stRef.current);
      } else {
        cancelScheduled(); // the audio clock may stall in the background; don't let beeps pile up
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [running, act]);

  // Sounds and buzzes. Only for steps that began just now, not ones replayed while catching up.
  const prev = useRef({ status: st.status, stepStartedAt: st.stepStartedAt });
  useEffect(() => {
    const p = prev.current;
    prev.current = { status: st.status, stepStartedAt: st.stepStartedAt };
    if (st.status === 'finished') {
      cancelScheduled();
      if (p.status !== 'finished') {
        finishChime();
        buzz([200, 100, 200, 100, 400]);
      }
      return;
    }
    scheduleSounds(st);
    if (p.stepStartedAt !== st.stepStartedAt && st.status === 'running' && Date.now() - st.stepStartedAt < 1500) {
      const work = currentStep(st).type === 'work';
      transitionBeep(work ? 'work' : 'rest');
      buzz(work ? 200 : [80, 60, 80]);
    }
  }, [st.status, st.endsAt, st.upSince, st.stepStartedAt]);

  useEffect(() => () => cancelScheduled(), []);

  const step = currentStep(st);
  const hold = step.type === 'work' && step.kind === 'hold';
  const isReps = step.type === 'work' && !hold;
  const left = remainingMs(st, now);
  const secLeft = left === null ? null : Math.ceil(left / 1000);
  const upSec = (upMs(st, now) ?? 0) / 1000;
  const up = Math.floor(upSec);
  const reached = hold && up >= rung.goal;

  // Screen-reader announcements: step changes, the last ten seconds of longer steps, and a goal reached.
  useEffect(() => {
    setAnnounce(describe(plan, st));
    // Only on a step or status change; announcing on every tick would talk over the practice.
  }, [st.index, st.status, st.stepStartedAt]);
  const tenLeft = running && secLeft === 10 && st.stepMs >= 15000;
  useEffect(() => {
    if (tenLeft) setAnnounce('10 seconds left.');
  }, [tenLeft]);
  useEffect(() => {
    if (!reached || !running) return;
    setAnnounce('Goal reached. Come down or keep going.');
    buzz([100, 60, 100]);
  }, [reached]);

  useWakeLock(st.status !== 'finished');

  // Audio may only start inside a tap (iOS). After a reload the first tap anywhere unlocks it.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock);
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const primary = useCallback(() => send(stRef.current.status === 'paused' ? 'resume' : 'done'), [send]);

  // Keyboard on desktop: Space = main button, ← back, → skip, P pause.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('button, input, dialog') || e.repeat) return;
      if (e.key === ' ' || e.key === 'Enter') primary();
      else if (e.key === 'ArrowRight') send('skip');
      else if (e.key === 'ArrowLeft') send('back');
      else if (e.key === 'p' || e.key === 'P') send(stRef.current.status === 'paused' ? 'resume' : 'pause');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [primary, send]);

  if (st.status === 'finished') return <Done plan={plan} st={st} />;

  const view = look(plan, step, st);
  const paused = st.status === 'paused';
  const sound = prefs?.sound ?? true;
  const count = secLeft ?? (hold ? up : rung.goal);
  const big = isReps || count < 60 ? String(count) : clock(count);
  // Reps have no ring. A hold fills it up to the goal, everything else runs it down.
  const ring = hold ? Math.min(1, upSec / rung.goal) : left === null ? null : Math.min(1, left / Math.max(1, st.stepMs));

  const sets = toSets(st);
  const last = step.type === 'rest' ? st.results[lastSetIndex(st)] : null;
  const doneSets = Math.floor(sets.length / (rung.each ? 2 : 1));
  const worthSaving = sets.length > 0 || up > 0;
  const loose = step.type === 'warm' || step.type === 'cool';

  function openEnd() {
    pausedByEnd.current = running;
    if (running) send('pause');
    setEnding(true);
  }
  function closeEnd() {
    setEnding(false);
    if (pausedByEnd.current) send('resume');
  }
  async function discard() {
    await db.active.delete('current');
    go('skill', plan.skillId);
  }

  const backButton = (
    <button key="back" onClick={() => send('back')}>
      Back
    </button>
  );
  const pauseButton = (
    <button key="pause" onClick={() => send('pause')}>
      Pause
    </button>
  );
  const onward =
    step.type === 'rest' && !paused ? (
      <button key="more" aria-label="Add 15 seconds" onClick={() => act((t) => ({ type: 'addTime', now: t, sec: 15 }))}>
        +15 s
      </button>
    ) : loose && !paused ? (
      <button key="all" onClick={() => send('skipAll')}>
        Skip all
      </button>
    ) : (
      <button key="skip" onClick={() => send('skip')}>
        Skip
      </button>
    );

  return (
    <div className="app play" data-paused={paused || undefined}>
      <header className="top ends">
        <button className="ib" aria-label="Stop practice" onClick={openEnd}>
          {Icon.close}
        </button>
        <button className="ib" aria-label={sound ? 'Mute sounds' : 'Turn sounds on'} onClick={() => void setPrefs({ sound: !sound })}>
          {sound ? Icon.soundOn : Icon.soundOff}
        </button>
      </header>
      <div className="now">
        <h1>{nb(view.title)}</h1>
        <p>
          {view.side && <b className="tape">{view.side}</b>} {view.sub}
        </p>
      </div>
      <div className="dial" data-clock={big.length > 2 || undefined} aria-hidden="true">
        <svg viewBox="0 0 300 300" fill="none">
          <circle className="face" cx="150" cy="150" r="126" />
          {ring !== null && (
            <>
              <circle className="track" cx="150" cy="150" r="136" />
              <circle className={reached ? 'ring full' : 'ring'} cx="150" cy="150" r="136" pathLength={100} strokeDasharray={`${ring * 100} 200`} strokeLinecap={ring < 1 ? 'round' : 'butt'} transform="rotate(-90 150 150)" />
            </>
          )}
        </svg>
        <b>{big}</b>
        <span>{paused ? 'paused' : reached ? 'goal reached!' : view.unit}</span>
      </div>
      <div className="under">
        <Branch />
        <Lemur pose={view.pose} />
        {typeof last === 'number' ? (
          <div className="fix">
            <b>Last set</b>
            <Stepper label="Last set" value={last} unit={rung.kind === 'hold' ? 's' : undefined} onStep={(d) => act((t) => ({ type: 'fix', now: t, value: last + d }))} />
          </div>
        ) : (
          <p>{reached ? 'Come down when you like, or keep going.' : view.cue}</p>
        )}
      </div>
      <Foot main={paused ? 'Resume' : view.main} onMain={primary} small={paused ? [backButton, onward] : [backButton, pauseButton, onward]} />
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </div>
      {ending &&
        (worthSaving ? (
          <Sheet
            title="Stop here?"
            text={`${doneSets} of ${rung.sets} sets done. You can still save it.`}
            onClose={closeEnd}
            away={{ label: 'Throw away', onClick: () => void discard() }}
            small={[{ label: 'Keep going', onClick: closeEnd }]}
            main={{ label: 'Save and stop', onClick: () => send('finish') }}
          />
        ) : (
          <Sheet
            title="Stop here?"
            text="No sets done yet, so there is nothing to save."
            onClose={closeEnd}
            small={[{ label: 'Stop', onClick: () => void discard() }]}
            main={{ label: 'Keep going', onClick: closeEnd }}
          />
        ))}
    </div>
  );
}
