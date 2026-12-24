import { useEffect, useState } from 'react';
import { db, getPrefs, newId } from '../db/db';
import { useLive } from '../db/useLive';
import { nextRest } from '../logic/format';
import { go } from '../router';
import type { Exercise, Routine, RoutineItem } from '../types';
import { Empty, Mat, Page, Pegs, Rung, Sheet, Switch } from '../ui/gym';
import { Icon } from '../ui/icons';
import { Library } from './Library';

/** `key` keeps a row's identity while it moves; it isn't saved. */
interface Draft {
  name: string;
  items: (RoutineItem & { key: string })[];
}

const toDraft = (r?: Routine): Draft => ({ name: r?.name ?? '', items: (r?.items ?? []).map((i) => ({ ...i, key: newId() })) });
const clamp = (n: number, max: number) => Math.min(max, Math.max(1, n));

function itemSummary(it: RoutineItem, ex: Exercise): string {
  const amount = ex.kind === 'hold' ? `${it.holdSec ?? ex.defaultSec ?? 30} s` : `${it.reps ?? ex.defaultReps ?? 10}`;
  return `${it.sets} × ${amount}${it.perSide ? ' each side' : ''}, ${it.restSec ? `${it.restSec} s rest` : 'no rest'}`;
}

export function RoutineEditor({ id }: { id: string }) {
  const isNew = id === 'new';
  const [routine, setRoutine] = useState<Routine | null | undefined>();
  const [draft, setDraft] = useState<Draft>(toDraft);
  const [saved, setSaved] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'leave' | 'delete' | null>(null);
  const exercises = useLive(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])), []);

  useEffect(() => {
    void (async () => {
      const r = isNew ? undefined : await db.routines.get(id);
      const d = toDraft(r);
      setDraft(d);
      setSaved(JSON.stringify(d));
      setRoutine(r ?? null);
    })();
  }, [id, isNew]);

  if (routine === undefined || !exercises) return null;
  if (!routine && !isNew) {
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

  const { items } = draft;
  const change = (patch: Partial<Draft>) => {
    setError('');
    setDraft({ ...draft, ...patch });
  };
  const setItem = (key: string, patch: Partial<RoutineItem>) => change({ items: items.map((it) => (it.key === key ? { ...it, ...patch } : it)) });
  const move = (i: number, by: 1 | -1) => {
    const next = [...items];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    change({ items: next });
  };

  async function add(ex: Exercise) {
    const { defaultRestSec } = await getPrefs();
    const stretchy = ex.category === 'stretch' || ex.category === 'mobility';
    const item = {
      key: newId(),
      exerciseId: ex.id,
      sets: stretchy ? 1 : 3,
      ...(ex.kind === 'hold' ? { holdSec: ex.defaultSec ?? 30 } : { reps: ex.defaultReps ?? 10 }),
      restSec: defaultRestSec,
      perSide: ex.unilateral,
    };
    change({ items: [...items, item] });
    setOpen(item.key);
    setPicking(false);
  }

  /** The draft as a routine, or null with a message when something is missing. */
  function build(base: Partial<Routine> & { id: string }): Routine | null {
    const name = draft.name.trim();
    const kept = items.filter((it) => exercises!.has(it.exerciseId));
    if (!name) return setError('Give it a name first.'), null;
    if (!kept.length) return setError('Add at least one exercise first.'), null;
    return { ...base, name, items: kept.map(({ key: _, ...it }) => it), updatedAt: Date.now() };
  }

  async function save() {
    const r = build(routine ?? { id: newId() });
    if (!r) return;
    await db.routines.put(r);
    go('play', r.id);
  }

  async function duplicate() {
    const r = build({ id: newId(), description: routine?.description });
    if (!r) return;
    await db.routines.add({ ...r, name: `${r.name.slice(0, 35)} copy` });
    go('edit', r.id);
  }

  async function remove() {
    await db.routines.delete(id);
    go('/');
  }

  if (picking) return <Library onPick={(e) => void add(e)} onBack={() => setPicking(false)} />;

  const leave = () => (isNew ? go('/') : go('play', id));
  return (
    <>
      <Page title={isNew ? 'New routine' : 'Edit routine'} foot={isNew ? 'thin' : 'mat'} onBack={() => (JSON.stringify(draft) === saved ? leave() : setSheet('leave'))}>
        <label className="field">
          Name
          <input value={draft.name} maxLength={40} placeholder="Name your routine" onChange={(e) => change({ name: e.target.value })} />
        </label>
        <Rung />
        {items.length === 0 && <p className="soft ed-empty">Nothing on the bars yet. Add your first exercise.</p>}
        <ul>
          {items.map((it, i) => {
            const ex = exercises.get(it.exerciseId);
            if (!ex) return null;
            const isOpen = open === it.key;
            const hold = ex.kind === 'hold';
            const amount = (hold ? (it.holdSec ?? ex.defaultSec) : (it.reps ?? ex.defaultReps)) ?? 10;
            return (
              <li key={it.key}>
                <div className="ed-row">
                  <button className="ed-name" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : it.key)}>
                    <b>{ex.name}</b>
                    {!isOpen && <small>{itemSummary(it, ex)}</small>}
                  </button>
                  <button className="ib" aria-label={`Move ${ex.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                    {Icon.up}
                  </button>
                  <button className="ib" aria-label={`Move ${ex.name} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                    {Icon.down}
                  </button>
                </div>
                {isOpen && (
                  <div className="ed-open">
                    <div>
                      <span className="soft">Sets</span>
                      <Pegs label="Sets" value={it.sets} onStep={(d) => setItem(it.key, { sets: clamp(it.sets + d, 10) })} />
                    </div>
                    <div>
                      <span className="soft">{hold ? 'Hold' : 'Reps'}</span>
                      <Pegs
                        label={hold ? 'Hold seconds' : 'Reps'}
                        value={amount}
                        unit={hold ? 's' : undefined}
                        onStep={(d) => setItem(it.key, hold ? { holdSec: clamp(amount + d * 5, 900) } : { reps: clamp(amount + d, 200) })}
                      />
                    </div>
                    <div>
                      <span className="soft">Rest</span>
                      <Pegs label="Rest seconds" value={it.restSec} unit="s" onStep={(d) => setItem(it.key, { restSec: nextRest(it.restSec, d) })} />
                    </div>
                    <div>
                      <span className="soft">Left, then right</span>
                      <Switch label={`${ex.name}: left, then right`} on={it.perSide} onChange={(perSide) => setItem(it.key, { perSide })} />
                    </div>
                    <button className="txt" onClick={() => change({ items: items.filter((x) => x.key !== it.key) })}>
                      Remove from routine
                    </button>
                  </div>
                )}
                <Rung />
              </li>
            );
          })}
        </ul>
        <button className="plank" onClick={() => setPicking(true)}>
          {Icon.plus} Add exercise
        </button>
        {error && (
          <p className="tape" role="alert">
            {error}
          </p>
        )}
      </Page>
      <Mat
        hot
        top={
          isNew
            ? undefined
            : [
                <button key="d" onClick={() => void duplicate()}>
                  Duplicate
                </button>,
                <button key="x" onClick={() => setSheet('delete')}>
                  Delete
                </button>,
              ]
        }
      >
        <button onClick={() => void save()}>Save</button>
      </Mat>
      {sheet === 'leave' && (
        <Sheet
          title="Leave without saving?"
          text="Your changes to this routine will be lost."
          onClose={() => setSheet(null)}
          actions={[
            { label: 'Leave', tone: 'hot', onClick: leave },
            { label: 'Keep editing', tone: 'cool', onClick: () => setSheet(null) },
          ]}
        />
      )}
      {sheet === 'delete' && (
        <Sheet
          title="Delete routine?"
          text="Workouts you did with it stay in your log."
          onClose={() => setSheet(null)}
          actions={[
            { label: 'Delete it', tone: 'hot', onClick: () => void remove() },
            { label: 'Keep it', tone: 'cool', onClick: () => setSheet(null) },
          ]}
        />
      )}
    </>
  );
}
