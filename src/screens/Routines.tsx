import { db } from '../db/db';
import { SEED_ROUTINES } from '../db/seed/routines';
import { useLive } from '../db/useLive';
import { estimateSec, toPlanItems } from '../engine/plan';
import { minutes } from '../logic/format';
import { go } from '../router';
import { Empty, Page, Rung } from '../ui/gym';
import { Icon } from '../ui/icons';
import { InstallHint } from '../ui/InstallHint';
import { Athlete } from '../ui/Lemur';

const STARTER_ORDER = SEED_ROUTINES.map((r) => r.id);

async function restoreStarters() {
  const have = new Set(await db.routines.toCollection().primaryKeys());
  await db.routines.bulkAdd(SEED_ROUTINES.filter((r) => !have.has(r.id)));
}

export function Routines() {
  const data = useLive(async () => {
    const [routines, exercises] = await Promise.all([db.routines.toArray(), db.exercises.toArray()]);
    return { routines, exercises: new Map(exercises.map((e) => [e.id, e])) };
  }, []);

  // Mine first (newest edit on top), then the starters in their shipped order.
  const routines = [...(data?.routines ?? [])].sort(
    (a, b) =>
      Number(!!a.starter) - Number(!!b.starter) ||
      b.updatedAt - a.updatedAt ||
      STARTER_ORDER.indexOf(a.id) - STARTER_ORDER.indexOf(b.id) ||
      a.name.localeCompare(b.name),
  );

  return (
    <Page
      title="Routines"
      foot="tabs"
      action={
        <button className="ib" aria-label="New routine" onClick={() => go('edit', 'new')}>
          {Icon.plus}
        </button>
      }
    >
      <InstallHint />
      {data && routines.length === 0 && (
        <Empty title="No routines left" text="Build one from the library, or bring back the six starters.">
          <button className="plank" onClick={() => go('edit', 'new')}>
            New routine
          </button>
          <button className="plank" onClick={() => void restoreStarters()}>
            Bring back starters
          </button>
        </Empty>
      )}
      <ul>
        {routines.map((r) => {
          const items = toPlanItems(r, data!.exercises);
          const first = items[0]?.category;
          return (
            <li key={r.id}>
              <button className="rt" onClick={() => go('play', r.id)}>
                <span>
                  <span className="disp">{r.name}</span>
                  <span className="soft">
                    {items.length} exercise{items.length === 1 ? '' : 's'}, {minutes(estimateSec(items))}
                  </span>
                </span>
                {first && (
                  <span className="rt-fig" data-hang={first === 'pull' || undefined}>
                    <Athlete category={first} size={88} />
                  </span>
                )}
              </button>
              <Rung />
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
