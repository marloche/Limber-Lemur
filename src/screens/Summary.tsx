import { useState } from 'react';
import { db, newId, type ActiveRow } from '../db/db';
import { activeMs, toEntries, type SessionState } from '../engine/session';
import { clock } from '../logic/format';
import { go } from '../router';
import type { Session } from '../types';
import { Empty, Mat, Page, Pegs, Rung, Sheet } from '../ui/gym';
import { Athlete } from '../ui/Lemur';

/** After the last step: check and fix the numbers, then save to the log. */
export function Summary({ boot, st }: { boot: ActiveRow; st: SessionState }) {
  const [entries, setEntries] = useState(() => toEntries(st, boot.items));
  const [open, setOpen] = useState<[entry: number, set: number] | null>(null);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const durationSec = Math.round(activeMs(st, st.finishedAt ?? Date.now()) / 1000);
  const setCount = entries.reduce((n, e) => n + e.sets.length, 0);

  function setActual(ei: number, si: number, value: number) {
    const v = Number.isFinite(value) ? Math.max(0, Math.min(9999, Math.round(value))) : 0;
    setEntries((es) => es.map((e, i) => (i !== ei ? e : { ...e, sets: e.sets.map((x, j) => (j !== si ? x : { ...x, actual: v })) })));
  }

  async function save() {
    setSaving(true);
    const session: Session = {
      id: newId(),
      routineId: boot.routineId,
      routineName: boot.routineName,
      startedAt: st.startedAt ?? Date.now(),
      finishedAt: st.finishedAt ?? Date.now(),
      durationSec,
      exerciseIds: [...new Set(entries.map((e) => e.exerciseId))],
      entries,
    };
    await db.transaction('rw', db.sessions, db.active, async () => {
      await db.sessions.add(session);
      await db.active.delete('current');
    });
    go('log');
  }

  async function discard() {
    await db.active.delete('current');
    go('/');
  }

  if (entries.length === 0) {
    return (
      <>
        <Page title="Workout done" foot="thin">
          <Empty title="Nothing to save" text="You ended before finishing a set, so there's nothing to log." />
        </Page>
        <Mat>
          <button onClick={() => void discard()}>Back</button>
        </Mat>
      </>
    );
  }

  return (
    <>
      <Page title="Workout done" foot="mat">
        <div className="fact done">
          <div>
            <b>{clock(durationSec)}</b>
            <span>active time</span>
          </div>
          <div>
            <b>{setCount}</b>
            <span>set{setCount === 1 ? '' : 's'}</span>
          </div>
          {boot.items[0] && <Athlete category={boot.items[0].category} size={60} />}
        </div>
        <Rung />
        <p className="soft sum-tip">Tap a number that's wrong to fix it.</p>
        <ul>
          {entries.map((e, ei) => {
            const unit = e.kind === 'reps' ? 'reps' : 'seconds';
            const sel = open?.[0] === ei ? open[1] : null;
            const name = (si: number) => {
              const { side } = e.sets[si];
              return `Set ${side ? Math.floor(si / 2) + 1 : si + 1}${side ? (side === 'L' ? ' left' : ' right') : ''}`;
            };
            return (
              <li key={`${e.exerciseId}-${ei}`} className="sum-ex">
                <b>{e.name}</b> <span className="soft">{unit}</span>
                <div className="sets">
                  {e.sets.map((x, si) => (
                    <button
                      key={si}
                      aria-label={`${name(si)}: ${x.actual} ${unit}`}
                      aria-pressed={sel === si}
                      data-less={x.actual < x.target || undefined}
                      onClick={() => setOpen(sel === si ? null : [ei, si])}
                    >
                      {x.side && <small>{x.side}</small>}
                      {x.actual}
                    </button>
                  ))}
                </div>
                {sel !== null && (
                  <div className="sum-fix">
                    <span className="soft">{name(sel)}</span>
                    <Pegs
                      label={`${name(sel)}, ${unit}`}
                      value={e.sets[sel].actual}
                      onStep={(d) => setActual(ei, sel, e.sets[sel].actual + d * (e.kind === 'reps' ? 1 : 5))}
                      onType={(v) => setActual(ei, sel, v)}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Page>
      <Mat hot top={<button onClick={() => setAsking(true)}>Discard</button>}>
        <button onClick={() => void save()} disabled={saving}>
          Save to log
        </button>
      </Mat>
      {asking && (
        <Sheet
          title="Discard workout?"
          text="It won't be logged."
          onClose={() => setAsking(false)}
          actions={[
            { label: 'Discard it', tone: 'hot', onClick: () => void discard() },
            { label: 'Keep it', tone: 'cool', onClick: () => setAsking(false) },
          ]}
        />
      )}
    </>
  );
}
