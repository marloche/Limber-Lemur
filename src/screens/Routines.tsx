import { db } from '../db/db';
import { useLive } from '../db/useLive';
import { estimateSec, toPlanItems } from '../engine/plan';
import { minutes } from '../logic/format';
import { go } from '../router';
import { SEED_ROUTINES } from '../db/seed/routines';

const STARTER_ORDER = SEED_ROUTINES.map((r) => r.id);

export function Routines() {
  const data = useLive(async () => {
    const [routines, exercises, active] = await Promise.all([
      db.routines.toArray(),
      db.exercises.toArray(),
      db.active.get('current'),
    ]);
    return { routines, exercises: new Map(exercises.map((e) => [e.id, e])), active };
  }, []);

  if (!data) return null;
  // Mine first (newest edit on top), then the starters in their shipped order.
  const rank = (id: string) => {
    const i = STARTER_ORDER.indexOf(id);
    return i === -1 ? STARTER_ORDER.length : i;
  };
  const routines = [...data.routines].sort(
    (a, b) =>
      Number(!!a.starter) - Number(!!b.starter) ||
      b.updatedAt - a.updatedAt ||
      rank(a.id) - rank(b.id) ||
      a.name.localeCompare(b.name),
  );

  async function start(id: string) {
    const active = data?.active;
    if (active && active.routineId !== id) {
      const what = active.state.status === 'finished' ? 'an unsaved workout' : 'a workout in progress';
      if (!confirm(`You have ${what} (${active.routineName}). Discard it and start this one?`)) return;
      await db.active.delete('current');
    }
    go('play', id);
  }

  return (
    <>
      <h1>Routines</h1>
      <ul className="cards">
        {routines.map((r) => {
          const items = toPlanItems(r, data.exercises);
          return (
            <li key={r.id} className="card routine-card">
              <div className="routine-text">
                <h2>{r.name}</h2>
                {r.description && <p className="muted">{r.description}</p>}
                <p className="meta">
                  {items.length} exercise{items.length === 1 ? '' : 's'} · ~{minutes(estimateSec(items))}
                </p>
              </div>
              <button
                className="btn btn-accent btn-start"
                onClick={() => void start(r.id)}
                disabled={items.length === 0}
                aria-label={`Start ${r.name}`}
              >
                Start
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
