import { useCallback, useEffect, useRef, useState } from 'react';
import { skillById, type Rung } from '../content/skills';
import { db, getPrefs, setPrefs, type ActiveRow } from '../db/db';
import { useLive } from '../db/useLive';
import type { Plan, Step } from '../engine/plan';
import { comingSet, currentStep, lastSetIndex, reduce, remainingMs, toSets, upMs, type Action, type SessionState } from '../engine/session';
import { clock, nb } from '../logic/format';
import { perSet } from '../logic/ladder';
import { cancelScheduled, finishChime, scheduleCountdown, scheduleGoal, transitionBeep, unlockAudio } from '../player/audio';
import { buzz } from '../player/haptics';
import { useWakeLock } from '../player/wakeLock';
import { go } from '../router';
import type { Side } from '../types';
import { Ladder, Mat, Pegs, Sheet } from '../ui/gym';
import { Icon } from '../ui/icons';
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
  return boot ? <Run boot={boot} /> : <div className="player" />;
}

const sideName = (rung: Rung, side: Side) => `${side === 'L' ? 'Left' : 'Right'} ${rung.each}`;

/** Everything a step puts on the screen, apart from the running number. */
function look(plan: Plan, step: Step, st: SessionState) {
  const { rung } = plan;
  if (step.type === 'warm' || step.type === 'cool') {
    const list = plan[step.type];
    const move = list[step.i];
    const after = list[step.i + 1]?.name ?? (step.type === 'warm' ? rung.name : null);
    return { title: move.name, sub: `${step.type === 'warm' ? 'Warm-up' : 'Stretch'} ${step.i + 1} of ${list.length}`, unit: 'seconds left', cue: move.cue, after };
  }
  if (step.type === 'rest') {
    const next = comingSet(st)!;
    return { title: 'Rest', sub: next.side === 'R' ? `Then the ${sideName(rung, 'R').toLowerCase()}` : `Then set ${next.set} of ${rung.sets}`, unit: '' };
  }
  const hold = step.type === 'work' && step.kind === 'hold';
  return {
    title: rung.name,
    sub: `Set ${step.set} of ${rung.sets}${hold ? `, goal ${rung.goal} s` : ''}`,
    side: step.side && sideName(rung, step.side),
    unit: step.type === 'lead' ? 'Get into position' : hold ? 'seconds up' : 'reps to reach',
    cue: rung.cue,
    after: step.type === 'work' && step.side === 'L' ? sideName(rung, 'R') : undefined,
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
  const up = Math.floor((upMs(st, now) ?? 0) / 1000);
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

  const primary = useCallback(() => {
    const s = stRef.current;
    if (s.status === 'paused') send('resume');
    else send(currentStep(s).type === 'work' ? 'done' : 'pause');
  }, [send]);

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
  const unit = paused ? 'Paused' : reached ? 'Goal! Come down or keep going' : view.unit;
  // A hold's bar has room past the goal, and a mark on it. Other steps run down from full.
  const part = hold ? ((upMs(st, now) ?? 0) / 1000 / rung.goal) * GOAL_AT : left === null ? null : left / Math.max(1, st.stepMs);

  const onLadder = skillById(plan.skillId)?.rungs ?? [];
  const sets = perSet(toSets(st));
  const onSet = comingSet(st)?.set ?? 0;
  const last = step.type === 'rest' ? st.results[lastSetIndex(st)] : null;
  const doneSets = Math.floor(toSets(st).length / (rung.each ? 2 : 1));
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

  return (
    <>
      <main className="player" data-paused={paused || undefined}>
        <div className="player-ladder">
          <Ladder rungs={onLadder.length} place={onLadder.findIndex((r) => r.id === rung.id)} lemur={loose ? 'ground' : 'climbing'} />
        </div>
        <div className="player-top">
          <button className="ib" aria-label={sound ? 'Mute sounds' : 'Turn sounds on'} onClick={() => void setPrefs({ sound: !sound })}>
            {sound ? Icon.soundOn : Icon.soundOff}
          </button>
          <button className="ib" aria-label="Stop practice" onClick={openEnd}>
            {Icon.close}
          </button>
        </div>
        <div className="now" data-long={view.title.length > 17 || undefined}>
          <div className="now-head">
            <h1 className="disp">{view.title}</h1>
            <p className="now-set">{view.sub}</p>
            {view.side && <p className="tape side">{view.side}</p>}
          </div>
          <div className="num" data-clock={big.length > 2 || undefined} data-side={view.side ? '' : undefined} aria-hidden="true">
            {big}
          </div>
          {part !== null && (
            <div className="bar" aria-hidden="true">
              <i style={{ width: `${Math.min(100, part * 100)}%` }} />
              {hold && <b style={{ left: `${GOAL_AT * 100}%` }} />}
            </div>
          )}
          <div className="now-say">
            {unit && <p className="unit">{unit}</p>}
            {typeof last === 'number' && (
              <div className="fixit">
                <span>
                  Last set
                  <span className="soft">Fix it here</span>
                </span>
                <Pegs label="Last set" value={last} unit={rung.kind === 'hold' ? 's' : undefined} onStep={(d) => act((t) => ({ type: 'fix', now: t, value: last + d }))} />
              </div>
            )}
            {!loose && (
              <ol className="tally" aria-label="Sets">
                {Array.from({ length: rung.sets }, (_, i) => (
                  <li key={i} data-hit={(i < doneSets && sets[i] >= rung.goal) || undefined} aria-current={i + 1 === onSet ? 'step' : undefined}>
                    {sets[i]}
                  </li>
                ))}
              </ol>
            )}
            {view.cue && <p className="soft cue">{view.cue}</p>}
            {view.after === null && <p className="next">Last one!</p>}
            {view.after && (
              <p className="next">
                <span className="soft">Next</span> {nb(view.after)}
              </p>
            )}
          </div>
        </div>
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {announce}
        </div>
      </main>
      <Mat
        hot={paused || isReps}
        top={[
          <button key="back" onClick={() => send('back')}>
            {Icon.prev} Back <kbd>←</kbd>
          </button>,
          paused || hold ? (
            <span key="mid" />
          ) : isReps ? (
            <button key="mid" onClick={() => send('pause')}>
              Pause
            </button>
          ) : loose ? (
            <button key="mid" onClick={() => send('skipAll')}>
              Skip all
            </button>
          ) : (
            <button key="mid" aria-label="Add 15 seconds" onClick={() => act((t) => ({ type: 'addTime', now: t, sec: 15 }))}>
              +15 s
            </button>
          ),
          <button key="skip" onClick={() => send('skip')}>
            Skip {Icon.next} <kbd>→</kbd>
          </button>,
        ]}
      >
        <button onClick={primary}>
          {paused ? 'Resume' : hold ? "I'm down" : isReps ? 'Done' : 'Pause'} <kbd>Space</kbd>
        </button>
      </Mat>
      {ending && (
        <Sheet
          title="Stop here?"
          text={doneSets > 0 || sets.length > 0 || up > 0 ? `${doneSets} of ${rung.sets} sets done. Finishing lets you check and save.` : 'No sets done yet, so there is nothing to save.'}
          onClose={closeEnd}
          actions={[
            ...(sets.length > 0 || up > 0 ? [{ label: 'Finish and review', tone: 'hot' as const, onClick: () => send('finish') }] : []),
            { label: 'Throw it away', tone: 'dull', onClick: () => void discard() },
            { label: 'Keep going', tone: 'cool', onClick: closeEnd },
          ]}
        />
      )}
    </>
  );
}

/** How far along the bar the goal mark sits. */
const GOAL_AT = 0.75;
