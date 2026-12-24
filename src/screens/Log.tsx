import { useState } from 'react';
import { db } from '../db/db';
import { useLive } from '../db/useLive';
import { amount, clock, shortDate, time } from '../logic/format';

export function Log() {
  const sessions = useLive(() => db.sessions.orderBy('startedAt').reverse().toArray(), []);
  const [open, setOpen] = useState<string | null>(null);

  if (!sessions) return null;

  return (
    <>
      <h1>Log</h1>
      {sessions.length === 0 ? (
        <p className="muted">No workouts yet. Finish a routine and save it, and it shows up here.</p>
      ) : (
        <ul className="list">
          {sessions.map((s) => {
            const sets = s.entries.reduce((n, e) => n + e.sets.length, 0);
            const isOpen = open === s.id;
            return (
              <li key={s.id}>
                <button className="row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
                  <span className="row-text">
                    <span className="row-title">{s.routineName}</span>
                    <span className="meta">
                      {shortDate(s.startedAt)} · {time(s.startedAt)} · {clock(s.durationSec)} · {sets} set{sets === 1 ? '' : 's'}
                    </span>
                  </span>
                </button>
                {isOpen && (
                  <ul className="entry-list">
                    {s.entries.map((e, i) => (
                      <li key={`${e.exerciseId}-${i}`}>
                        <b>{e.name}</b>
                        <span className="meta">
                          {e.sets.map((x) => `${x.side ? `${x.side} ` : ''}${amount(e.kind, x.actual)}`).join(' · ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
