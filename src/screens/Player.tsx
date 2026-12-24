import { useCallback, useEffect, useRef, useState } from 'react';
import { db, getPrefs, setPrefs, type ActiveRow } from '../db/db';
import { useLive } from '../db/useLive';
import { buildSteps, toPlanItems, type PlanItem, type Step } from '../engine/plan';
import {
  createSession,
  nextWorkIndex,
  reduce,
  remainingMs,
  type Action,
  type SessionState,
} from '../engine/session';
import { clock } from '../logic/format';
import { cancelScheduled, finishChime, scheduleCountdown, transitionBeep, unlockAudio } from '../player/audio';
import { buzz } from '../player/haptics';
import { useWakeLock } from '../player/wakeLock';
import { go } from '../router';
import { Icon } from '../ui/icons';
import { Summary } from './Summary';

/** Loads the workout in progress for this routine, or builds a fresh one. */
export function Player({ routineId }: { routineId: string }) {
  const [boot, setBoot] = useState<ActiveRow | 'missing' | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const act = await db.active.get('current');
      let row: ActiveRow | 'missing' = 'missing';
      if (act && act.routineId === routineId) {
        row = act;
      } else {
        const routine = await db.routines.get(routineId);
        if (routine) {
          const exs = await db.exercises.bulkGet(routine.items.map((i) => i.exerciseId));
          const map = new Map(exs.filter((e) => e !== undefined).map((e) => [e.id, e]));
          const items = toPlanItems(routine, map);
          row = { id: 'current', routineId, routineName: routine.name, items, state: createSession(buildSteps(items)) };
        }
      }
      if (!cancelled) setBoot(row);
    })();
    return () => {
      cancelled = true;
    };
  }, [routineId]);

  if (boot === null) return <div className="player" />;
  if (boot === 'missing') {
    return (
      <main className="screen">
        <h1>Routine not found</h1>
        <button className="btn" onClick={() => go('/')}>
          Back to routines
        </button>
      </main>
    );
  }
  return <Run boot={boot} />;
}

type SimpleAction = Exclude<Action['type'], 'addTime'>;

function sideName(side?: 'L' | 'R') {
  return side === 'L' ? 'Left' : side === 'R' ? 'Right' : '';
}

function workLabel(step: Extract<Step, { type: 'work' }>, item: PlanItem) {
  const side = step.side ? ` · ${sideName(step.side)}` : '';
  return `Set ${step.set}/${item.sets}${side}`;
}

function describe(st: SessionState, items: PlanItem[]): string {
  if (st.status === 'finished') return 'Workout complete.';
  if (st.status === 'paused') return 'Paused.';
  const step = st.steps[st.index];
  if (!step) return '';
  const nextIdx = nextWorkIndex(st);
  const next = nextIdx >= 0 ? (st.steps[nextIdx] as Extract<Step, { type: 'work' }>) : null;
  switch (step.type) {
    case 'lead':
      return `Get ready. First: ${next ? items[next.item].name : ''}.`;
    case 'switch':
      return 'Switch sides.';
    case 'rest':
      return `Rest ${step.sec} seconds.${next ? ` Next: ${items[next.item].name}.` : ''}`;
    case 'work': {
      const it = items[step.item];
      const side = step.side ? `, ${sideName(step.side)} side` : '';
      return step.kind === 'reps'
        ? `${it.name}, set ${step.set} of ${it.sets}${side}: ${step.target} reps. Tap Done when finished.`
        : `${it.name}, set ${step.set} of ${it.sets}${side}: hold ${step.target} seconds.`;
    }
  }
}

function Run({ boot }: { boot: ActiveRow }) {
  const { items } = boot;
  // A restored workout catches up on whatever happened while the page was closed.
  const [st, setSt] = useState(() => reduce(boot.state, { type: 'tick', now: Date.now() }));
  const [now, setNow] = useState(() => Date.now());
  const [showEnd, setShowEnd] = useState(false);
  const [announce, setAnnounce] = useState('');
  const prefs = useLive(() => getPrefs(), []);
  const stRef = useRef(st);

  const send = useCallback((type: SimpleAction) => {
    unlockAudio();
    const t = Date.now();
    setNow(t);
    setSt((s) => reduce(s, { type, now: t }));
  }, []);

  const addTime = useCallback((sec: number) => {
    const t = Date.now();
    setNow(t);
    setSt((s) => reduce(s, { type: 'addTime', now: t, sec }));
  }, []);

  // Save every real change (ticks that change nothing return the same object), so a reload resumes here.
  useEffect(() => {
    stRef.current = st;
    if (st.status !== 'ready') void db.active.put({ ...boot, state: st });
  }, [st, boot]);

  // The clock only re-renders and asks "has endsAt passed?". Timing itself comes from timestamps.
  const running = st.status === 'running';
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      setSt((s) => reduce(s, { type: 'tick', now: t }));
    };
    const id = setInterval(tick, 250);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        tick();
        const s = stRef.current;
        if (s.status === 'running' && s.endsAt !== null) scheduleCountdown(s.endsAt);
      } else {
        cancelScheduled(); // the audio clock may stall in the background; don't let beeps pile up
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [running]);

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
    if (st.status === 'running' && st.endsAt !== null) scheduleCountdown(st.endsAt);
    else cancelScheduled();
    const entered = p.stepStartedAt !== st.stepStartedAt;
    if (entered && st.status === 'running' && st.stepStartedAt !== null && Date.now() - st.stepStartedAt < 1500) {
      const work = st.steps[st.index]?.type === 'work';
      transitionBeep(work ? 'work' : 'rest');
      buzz(work ? 200 : [80, 60, 80]);
    }
  }, [st.status, st.endsAt, st.stepStartedAt, st.index, st.steps]);

  useEffect(() => () => cancelScheduled(), []);

  // Screen-reader announcements: step changes, and "10 seconds left" on longer steps.
  useEffect(() => {
    if (st.status !== 'ready') setAnnounce(describe(st, items));
    // Only on a step or status change; announcing on every tick would talk over the workout.
  }, [st.index, st.status, st.stepStartedAt]);
  const remaining = remainingMs(st, now);
  const secLeft = remaining === null ? null : Math.ceil(remaining / 1000);
  const tenLeft = running && secLeft === 10 && st.stepMs >= 15000;
  useEffect(() => {
    if (tenLeft) setAnnounce('10 seconds left.');
  }, [tenLeft]);

  useWakeLock(st.status === 'running' || st.status === 'paused');

  // Audio may only start inside a tap (iOS). After a reload the first tap anywhere unlocks it.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock);
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const step = st.steps[st.index];
  const isRepsWork = step?.type === 'work' && step.kind === 'reps';

  const primary = useCallback(() => {
    const s = stRef.current;
    const cur = s.steps[s.index];
    if (s.status === 'ready') send('start');
    else if (s.status === 'paused') send('resume');
    else if (cur?.type === 'work' && cur.kind === 'reps') send('done');
    else send('pause');
  }, [send]);

  // Keyboard on desktop: Space = main button, ← back, → skip, P pause.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('button, input, select, textarea, [role="dialog"]')) return;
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

  if (st.status === 'finished') return <Summary boot={boot} st={st} />;

  async function discard() {
    if (st.status !== 'ready' && !confirm("Discard this workout? It won't be logged.")) return;
    await db.active.delete('current');
    go('/');
  }

  const sound = prefs?.sound ?? true;
  const muteButton = (
    <button
      className="icon-btn"
      aria-label={sound ? 'Mute sounds' : 'Turn sounds on'}
      aria-pressed={!sound}
      onClick={() => void setPrefs({ sound: !sound })}
    >
      {sound ? Icon.soundOn : Icon.soundOff}
    </button>
  );

  if (st.status === 'ready' || !step) {
    return (
      <div className="player" data-phase="ready">
        <header className="player-top">
          <button className="icon-btn" aria-label="Back to routines" onClick={() => void discard()}>
            {Icon.close}
          </button>
          <span className="player-progress-text">{items.length} exercises</span>
          {muteButton}
        </header>
        <div className="player-main">
          <p className="phase-label">Ready</p>
          <h1 className="ex-name">{boot.routineName}</h1>
          <ol className="ready-list">
            {items.map((it, i) => (
              <li key={i}>
                {it.name}
                <span className="meta">
                  {' '}
                  {it.sets}×{it.kind === 'reps' ? it.target : `${it.target}s`}
                  {it.perSide ? ' per side' : ''}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="controls">
          <button className="btn btn-primary btn-huge" onClick={primary} disabled={st.steps.length === 0}>
            Start
          </button>
        </div>
      </div>
    );
  }

  // What to show: the current exercise while working; the coming one during rest, lead-in and switch.
  const focusIdx = step.type === 'work' || step.type === 'switch' ? st.index : nextWorkIndex(st);
  const focusStep = st.steps[focusIdx] as Extract<Step, { type: 'work' | 'switch' }> | undefined;
  const focusItem = focusStep ? items[focusStep.item] : undefined;
  const afterIdx = nextWorkIndex(st, focusIdx);
  const after = afterIdx >= 0 ? (st.steps[afterIdx] as Extract<Step, { type: 'work' }>) : null;

  const workSteps = st.steps.filter((x) => x.type === 'work').length;
  const doneSteps = st.results.filter((r) => r !== null).length;

  let phase = 'work';
  let label = '';
  switch (step.type) {
    case 'lead':
      phase = 'prep';
      label = 'Get ready';
      break;
    case 'switch':
      phase = 'prep';
      label = 'Switch sides · Right next';
      break;
    case 'rest':
      phase = 'rest';
      label = 'Rest · up next';
      break;
    case 'work':
      label = workLabel(step, items[step.item]);
  }
  if (st.status === 'paused') label = `Paused · ${label}`;

  const primaryLabel = st.status === 'paused' ? 'Resume' : isRepsWork ? 'Done' : 'Pause';
  const nextWorkLabel =
    focusStep?.type === 'work' && step.type !== 'work' && focusItem ? workLabel(focusStep, focusItem) : null;

  return (
    <div className="player" data-phase={phase} data-paused={st.status === 'paused' || undefined}>
      <header className="player-top">
        <button className="icon-btn" aria-label="End workout" onClick={() => setShowEnd(true)}>
          {Icon.close}
        </button>
        <span className="player-progress-text">
          {focusStep ? `Exercise ${focusStep.item + 1}/${items.length}` : ''}
        </span>
        {muteButton}
      </header>
      <div
        className="progress"
        role="progressbar"
        aria-label="Workout progress"
        aria-valuemin={0}
        aria-valuemax={workSteps}
        aria-valuenow={doneSteps}
      >
        <div style={{ width: `${(doneSteps / Math.max(1, workSteps)) * 100}%` }} />
      </div>

      <div className="player-main">
        <p className="phase-label">{label}</p>
        <h1 className="ex-name">{focusItem?.name ?? 'Finish'}</h1>
        {nextWorkLabel && <p className="phase-sub">{nextWorkLabel}</p>}
        <p className="cue">{focusItem?.cue}</p>
        <div className="big" aria-hidden="true">
          {secLeft !== null ? (
            clock(secLeft)
          ) : step.type === 'work' ? (
            <>
              {step.target}
              <span className="big-unit">reps</span>
            </>
          ) : null}
        </div>
        <p className="next-up">
          {after ? (
            <>
              Next: <b>{items[after.item].name}</b>
              {after.item === focusStep?.item ? ` · ${workLabel(after, items[after.item])}` : ''}
            </>
          ) : (
            'Last one!'
          )}
        </p>
      </div>

      <div className="controls">
        <div className="controls-row">
          <button className="btn btn-side" onClick={() => send('back')} aria-label="Back to previous set">
            {Icon.prev}
            <span>Back</span>
          </button>
          <button className="btn btn-primary btn-huge" onClick={primary}>
            {primaryLabel}
          </button>
          <button className="btn btn-side" onClick={() => send('skip')} aria-label="Skip">
            {Icon.next}
            <span>Skip</span>
          </button>
        </div>
        <div className="controls-row controls-secondary">
          {step.type === 'rest' && (
            <button className="btn" onClick={() => addTime(15)}>
              +15 s
            </button>
          )}
          {isRepsWork && st.status === 'running' && (
            <button className="btn" onClick={() => send('pause')}>
              Pause
            </button>
          )}
        </div>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </div>

      {showEnd && (
        <div className="sheet-backdrop" onClick={() => setShowEnd(false)}>
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="end-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="end-title">End workout?</h2>
            <button
              className="btn btn-accent"
              onClick={() => {
                setShowEnd(false);
                send('finish');
              }}
            >
              Finish and review
            </button>
            <button className="btn btn-danger" onClick={() => void discard()}>
              Discard workout
            </button>
            <button className="btn btn-ghost" onClick={() => setShowEnd(false)} autoFocus>
              Keep going
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
