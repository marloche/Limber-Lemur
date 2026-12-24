import { useState } from 'react';
import { db, newId, type ActiveRow } from '../db/db';
import { activeMs, toEntries, type SessionState } from '../engine/session';
import { clock, shortDate } from '../logic/format';
import { go } from '../router';
import type { Session } from '../types';

/** After the last step: check and fix the numbers, then save to the log. */
export function Summary({ boot, st }: { boot: ActiveRow; st: SessionState }) {
  const [entries, setEntries] = useState(() => toEntries(st, boot.items));
  const [saving, setSaving] = useState(false);
  const durationSec = Math.round(activeMs(st, st.finishedAt ?? Date.now()) / 1000);
  const setCount = entries.reduce((n, e) => n + e.sets.length, 0);

  function setActual(ei: number, si: number, value: number) {
    const v = Number.isFinite(value) ? Math.max(0, Math.min(9999, Math.round(value))) : 0;
    setEntries((es) =>
      es.map((e, i) => (i !== ei ? e : { ...e, sets: e.sets.map((x, j) => (j !== si ? x : { ...x, actual: v })) })),
    );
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
    if (!confirm("Discard this workout? It won't be logged.")) return;
    await db.active.delete('current');
    go('/');
  }

  return (
    <main className="screen summary">
      <p className="phase-label">Workout complete</p>
      <h1>{boot.routineName}</h1>
      <p className="meta">
        {shortDate(st.startedAt ?? Date.now())} · {clock(durationSec)} active · {setCount} set{setCount === 1 ? '' : 's'}
      </p>

      {entries.length === 0 ? (
        <p className="muted">No sets were done, so there's nothing to log.</p>
      ) : (
        <>
          <p className="muted">Fix any number that's off, then save.</p>
          <ul className="cards">
            {entries.map((e, ei) => (
              <li key={`${e.exerciseId}-${ei}`} className="card">
                <h2>{e.name}</h2>
                <ul className="set-list">
                  {e.sets.map((x, si) => {
                    const label = `Set ${si + 1}${x.side ? ` ${x.side === 'L' ? 'left' : 'right'}` : ''}`;
                    const unit = e.kind === 'reps' ? 'reps' : 's';
                    const step = e.kind === 'reps' ? 1 : 5;
                    return (
                      <li key={si} className="set-row">
                        <span className="set-label">
                          {label}
                          <span className="meta"> / {x.target}</span>
                        </span>
                        <span className="stepper">
                          <button
                            className="btn"
                            aria-label={`${label}: less`}
                            onClick={() => setActual(ei, si, x.actual - step)}
                          >
                            −
                          </button>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            aria-label={`${label}, ${unit === 's' ? 'seconds' : 'reps'}`}
                            value={x.actual}
                            onChange={(ev) => setActual(ei, si, ev.target.valueAsNumber)}
                          />
                          <button
                            className="btn"
                            aria-label={`${label}: more`}
                            onClick={() => setActual(ei, si, x.actual + step)}
                          >
                            +
                          </button>
                          <span className="unit">{unit}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="summary-actions">
        {entries.length > 0 && (
          <button className="btn btn-primary btn-huge" onClick={() => void save()} disabled={saving}>
            Save to log
          </button>
        )}
        <button className="btn btn-ghost" onClick={() => void discard()}>
          Discard
        </button>
      </div>
    </main>
  );
}
