import { useCallback, useEffect, useRef, useState } from 'react';
import { db, getPrefs, setPrefs, type ActiveRow } from '../db/db';
import { useLive } from '../db/useLive';
import { buildSteps, estimateSec, toPlanItems, type PlanItem, type Step } from '../engine/plan';
import {
  createSession,
  nextWorkIndex,
  reduce,
  remainingMs,
  type Action,
  type SessionState,
} from '../engine/session';
import { clock, minutes } from '../logic/format';
import { cancelScheduled, finishChime, scheduleCountdown, transitionBeep, unlockAudio } from '../player/audio';
import { buzz } from '../player/haptics';
import { useWakeLock } from '../player/wakeLock';
import { go } from '../router';
import { Empty, Ladder, Mat, Page, rungVars, Sheet } from '../ui/gym';
import { Icon } from '../ui/icons';
import { Summary } from './Summary';

/** Loads the workout in progress for this routine, or builds a fresh one. */
export function Player({ routineId }: { routineId: string }) {
  const [boot, setBoot] = useState<ActiveRow | 'missing' | null>(null);
  const [about, setAbout] = useState<string>();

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
          if (!cancelled) setAbout(routine.description);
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
      <Page title="Routines" foot="none" onBack={() => go('/')}>
        <Empty title="That one's gone" text="This routine was deleted. Its old workouts are still in your log.">
          <button className="plank" onClick={() => go('/')}>
            Back to routines
          </button>
        </Empty>
      </Page>
    );
  }
  return <Run boot={boot} about={about} />;
}

type WorkStep = Extract<Step, { type: 'work' }>;
type SimpleAction = Exclude<Action['type'], 'addTime'>;

function sideName(side?: 'L' | 'R') {
  return side === 'L' ? 'Left' : side === 'R' ? 'Right' : '';
}

/** Rungs an item takes on the ladder. */
const rungsOf = (it: PlanItem) => it.sets * (it.perSide ? 2 : 1);

/** The first rung of each item. */
function rungStarts(items: PlanItem[]): number[] {
  let n = 0;
  return items.map((it) => {
    const at = n;
    n += rungsOf(it);
    return at;
  });
}

/** Tall enough that no two names on the plan touch. */
function planHeight(items: PlanItem[]): number {
  let gap = 0;
  for (let i = 1; i < items.length; i++) gap = Math.max(gap, 48 / (rungsOf(items[i - 1]) + rungsOf(items[i])));
  return gap * Math.max(1, items.reduce((n, it) => n + rungsOf(it), 0) - 1) + PLAN_PAD;
}
const PLAN_PAD = 80; // room under the first rung and over the last, as in .plan in styles.css

function describe(st: SessionState, items: PlanItem[]): string {
  if (st.status === 'finished') return 'Workout complete.';
  if (st.status === 'paused') return 'Paused.';
  const step = st.steps[st.index];
  if (!step) return '';
  const nextIdx = nextWorkIndex(st);
  const next = nextIdx >= 0 ? (st.steps[nextIdx] as WorkStep) : null;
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

function Run({ boot, about }: { boot: ActiveRow; about?: string }) {
  const { items } = boot;
  // A restored workout catches up on whatever happened while the page was closed.
  const [st, setSt] = useState(() => reduce(boot.state, { type: 'tick', now: Date.now() }));
  const [now, setNow] = useState(() => Date.now());
  const [sheet, setSheet] = useState<'end' | 'replace' | null>(null);
  const pausedByEnd = useRef(false);
  const other = useLive(() => db.active.get('current'), []);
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

  const blocked = other && other.routineId !== boot.routineId ? other : null;
  const primary = useCallback(() => {
    const s = stRef.current;
    const cur = s.steps[s.index];
    if (s.status === 'ready') {
      if (blocked) setSheet('replace');
      else if (s.steps.length > 0) send('start');
    }
    else if (s.status === 'paused') send('resume');
    else if (cur?.type === 'work' && cur.kind === 'reps') send('done');
    else send('pause');
  }, [send, blocked]);

  // Keyboard on desktop: Space = main button, ← back, → skip, P pause.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('button, input, select, textarea, dialog')) return;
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
    await db.active.delete('current');
    go('/');
  }

  const rungs = items.reduce((n, it) => n + rungsOf(it), 0);
  const starts = rungStarts(items);

  if (st.status === 'ready' || !step) {
    return (
      <>
        <main className="ready">
          <div className="ready-top">
            <button className="ib" aria-label="Back to routines" onClick={() => go('/')}>
              {Icon.back}
            </button>
            <button className="ib" aria-label="Edit routine" onClick={() => go('edit', boot.routineId)}>
              {Icon.pen}
            </button>
          </div>
          <h1 className="disp">{boot.routineName}</h1>
          {about && <p className="soft">{about}</p>}
          {items.length === 0 && <p>There are no exercises left in this routine. Edit it to add some.</p>}
          <div className="plan">
            <Ladder rungs={rungs} current={-1} starts={starts} minHeight={planHeight(items)}>
              <ol>
                {items.map((it, i) => (
                  <li key={i} style={rungVars(starts[i] + (rungsOf(it) - 1) / 2)}>
                    <span>{it.name}</span>
                    <span className="soft">
                      {it.sets} × {it.target}
                      {it.kind === 'hold' ? ' s' : ''}
                    </span>
                  </li>
                ))}
              </ol>
            </Ladder>
          </div>
        </main>
        <Mat
          hot
          top={[
            <span key="n">
              {rungs} set{rungs === 1 ? '' : 's'}
            </span>,
            <span key="t">{minutes(estimateSec(items))}</span>,
          ]}
        >
          <button onClick={primary} disabled={st.steps.length === 0 || items.length === 0}>
            Start
          </button>
        </Mat>
        {sheet === 'replace' && blocked && (
          <Sheet
            title="Start a new one?"
            text={`${blocked.routineName} ${blocked.state.status === 'finished' ? "isn't saved yet" : 'is still in progress'}. Starting this one discards it.`}
            onClose={() => setSheet(null)}
            actions={[
              {
                label: 'Discard and start',
                tone: 'hot',
                onClick: () => {
                  setSheet(null);
                  send('start');
                },
              },
              { label: 'Go to that one', tone: 'dull', onClick: () => go('play', blocked.routineId) },
              { label: 'Not now', tone: 'cool', onClick: () => setSheet(null) },
            ]}
          />
        )}
      </>
    );
  }

  // The set on screen: this one while working, the coming one during lead-in, rest and switch.
  const shownIdx = step.type === 'work' ? st.index : nextWorkIndex(st);
  const shown = st.steps[shownIdx] as WorkStep;
  const item = items[shown.item];
  const afterIdx = nextWorkIndex(st, shownIdx);
  const after = afterIdx >= 0 ? (st.steps[afterIdx] as WorkStep) : null;
  const rung = st.steps.slice(0, shownIdx).filter((x) => x.type === 'work').length;
  const doneSets = st.results.filter((r) => r !== null).length;

  const paused = st.status === 'paused';
  const waiting = paused || isRepsWork;
  const sound = prefs?.sound ?? true;
  const lead = step.type === 'lead' ? 'First up, set' : step.type === 'rest' ? 'Up next, set' : 'Set';
  const unit = paused
    ? 'Paused'
    : isRepsWork
      ? 'reps'
      : { lead: 'Get ready', switch: 'Switch sides', rest: 'Rest, seconds', work: 'Hold, seconds' }[step.type];
  const big = secLeft === null ? String(shown.target) : secLeft >= 60 ? clock(secLeft) : String(secLeft);
  const nextLabel = !after
    ? 'Last one!'
    : after.item !== shown.item
      ? items[after.item].name
      : after.set === shown.set
        ? `${sideName(after.side)} side`
        : `Set ${after.set} of ${item.sets}`;

  function openEnd() {
    pausedByEnd.current = st.status === 'running';
    if (pausedByEnd.current) send('pause');
    setSheet('end');
  }
  function closeEnd() {
    setSheet(null);
    if (pausedByEnd.current) send('resume');
  }

  return (
    <>
      <main className="player" data-paused={paused || undefined}>
        <div
          className="player-ladder"
          role="progressbar"
          aria-label="Workout progress"
          aria-valuemin={0}
          aria-valuemax={rungs}
          aria-valuenow={doneSets}
          aria-valuetext={`${doneSets} of ${rungs} sets done`}
        >
          <Ladder rungs={rungs} current={rung} starts={starts} climber />
        </div>
        <div className="player-top">
          <button className="ib" aria-label={sound ? 'Mute sounds' : 'Turn sounds on'} onClick={() => void setPrefs({ sound: !sound })}>
            {sound ? Icon.soundOn : Icon.soundOff}
          </button>
          <button className="ib" aria-label="End workout" onClick={openEnd}>
            {Icon.close}
          </button>
        </div>
        <div className="now" data-long={item.name.length > 20 || undefined}>
          <div className="now-head">
            <h1 className="disp">{item.name}</h1>
            <p className="now-set">
              {lead} {shown.set} of {item.sets}
            </p>
            {shown.side && <p className="tape side">{sideName(shown.side)} side</p>}
          </div>
          <div className="num" data-clock={big.length > 2 || undefined} data-side={shown.side ? '' : undefined} aria-hidden="true">
            {big}
          </div>
          {remaining !== null && (
            <div className="bar" aria-hidden="true">
              <i style={{ width: `${Math.min(100, (remaining / Math.max(1, st.stepMs)) * 100)}%` }} />
            </div>
          )}
          <div className="now-say">
            <p className="unit">{unit}</p>
            <p className="soft cue">{item.cue}</p>
            <p className="next">
              {after && <span className="soft">{step.type === 'work' ? 'Next' : 'Then'} </span>}
              {nextLabel}
            </p>
          </div>
        </div>
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {announce}
        </div>
      </main>
      <Mat
        hot={waiting}
        top={[
          <button key="back" onClick={() => send('back')}>
            {Icon.prev} Back <kbd>←</kbd>
          </button>,
          step.type === 'rest' ? (
            <button key="mid" aria-label="Add 15 seconds" onClick={() => addTime(15)}>
              +15 s
            </button>
          ) : isRepsWork && !paused ? (
            <button key="mid" onClick={() => send('pause')}>
              Pause
            </button>
          ) : (
            <span key="mid" />
          ),
          <button key="skip" onClick={() => send('skip')}>
            Skip {Icon.next} <kbd>→</kbd>
          </button>,
        ]}
      >
        <button onClick={primary}>
          {paused ? 'Resume' : isRepsWork ? 'Done' : 'Pause'} <kbd>Space</kbd>
        </button>
      </Mat>
      {sheet === 'end' && (
        <Sheet
          title="End workout?"
          text={`${doneSets} of ${rungs} sets done. Finishing lets you check them and save.`}
          onClose={closeEnd}
          actions={[
            { label: 'Finish and review', tone: 'hot', onClick: () => send('finish') },
            { label: 'Discard workout', tone: 'dull', onClick: () => void discard() },
            { label: 'Keep going', tone: 'cool', onClick: closeEnd },
          ]}
        />
      )}
    </>
  );
}
