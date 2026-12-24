import { useEffect, useState } from 'react';
import { db, newId } from '../db/db';
import { SEED_EXERCISES } from '../db/seed/exercises';
import { useLive } from '../db/useLive';
import { leadsTo } from '../logic/library';
import type { Exercise } from '../types';
import { CategoryPicker, Choice, Empty, Mat, Page, Pegs, Sheet, Switch } from '../ui/gym';
import { Icon } from '../ui/icons';

const AREAS = [...new Set(SEED_EXERCISES.flatMap((e) => e.targets))].sort();
const MAX_NAME = 40;

interface Props {
  /** 'new', or the exercise to edit. */
  id: string;
  name?: string;
  onBack: () => void;
  /** With the saved exercise, or null after deleting it. */
  onDone: (e: Exercise | null) => void;
}

const blank = (name: string): Exercise => ({
  id: newId(), name: name.slice(0, MAX_NAME), category: 'push', targets: [], kind: 'reps', defaultReps: 8, defaultSec: 30, unilateral: false, cue: '', origin: 'custom',
});

export function ExerciseForm({ id, name = '', onBack, onDone }: Props) {
  const isNew = id === 'new';
  const [saved, setSaved] = useState<Exercise | null | undefined>(() => (isNew ? blank(name) : undefined));
  const [ex, setEx] = useState<Exercise | null | undefined>(saved);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'leave' | 'delete' | null>(null);
  const all = useLive(() => db.exercises.orderBy('name').toArray(), []);
  const usedIn = useLive(() => db.routines.filter((r) => r.items.some((i) => i.exerciseId === id)).count(), [id]) ?? 0;

  useEffect(() => {
    if (isNew) return;
    void db.exercises.get(id).then((e) => {
      const full = e ? { ...e, defaultReps: e.defaultReps ?? 8, defaultSec: e.defaultSec ?? 30 } : null;
      setSaved(full);
      setEx(full);
    });
  }, [id, isNew]);

  if (ex === undefined || !all) return null;
  if (ex === null) {
    return (
      <Page title="Exercise" foot="none" onBack={onBack}>
        <Empty title="That one's gone" text="This exercise was deleted." />
      </Page>
    );
  }

  const set = (patch: Partial<Exercise>) => {
    setError('');
    setEx({ ...ex, ...patch });
  };
  const reps = ex.kind === 'reps';
  const value = (reps ? ex.defaultReps : ex.defaultSec) ?? 1;
  const setValue = (v: number) => {
    const n = Number.isFinite(v) ? Math.min(999, Math.max(1, Math.round(v))) : 1;
    set(reps ? { defaultReps: n } : { defaultSec: n });
  };
  // Linking to an easier version of itself would make a loop.
  const harder = all.filter((e) => !leadsTo(e.id, ex.id, all));

  async function save() {
    const e = { ...ex!, name: ex!.name.trim(), cue: ex!.cue.trim() };
    if (!e.name) return setError('Give it a name first.');
    if (e.kind === 'reps') delete e.defaultSec;
    else delete e.defaultReps;
    if (!e.nextId) delete e.nextId;
    await db.exercises.put(e);
    onDone(e);
  }

  async function remove() {
    await db.transaction('rw', db.exercises, db.routines, async () => {
      await db.exercises.delete(ex!.id);
      await db.exercises.filter((e) => e.nextId === ex!.id).modify((e) => void delete e.nextId);
      await db.routines
        .filter((r) => r.items.some((i) => i.exerciseId === ex!.id))
        .modify((r) => void (r.items = r.items.filter((i) => i.exerciseId !== ex!.id)));
    });
    onDone(null);
  }

  const dirty = JSON.stringify(ex) !== JSON.stringify(saved);
  const canDelete = !isNew && ex.origin === 'custom';

  return (
    <>
      <Page title={isNew ? 'New exercise' : 'Edit exercise'} foot={canDelete ? 'mat' : 'thin'} onBack={() => (dirty ? setSheet('leave') : onBack())}>
        <label className="field">
          Name
          <input value={ex.name} maxLength={MAX_NAME} placeholder="Name your exercise" onChange={(e) => set({ name: e.target.value })} />
        </label>
        <CategoryPicker value={ex.category} onPick={(category) => set({ category })} />
        <Choice label="How it's counted" value={ex.kind} options={[['reps', 'Count reps'], ['hold', 'Hold for time']]} onChange={(kind) => set({ kind })} />
        <div className="li">
          <span>{reps ? 'Reps per set' : 'Seconds per set'}</span>
          <Pegs label={reps ? 'Reps per set' : 'Seconds per set'} value={value} onStep={(d) => setValue(value + d * (reps ? 1 : 5))} onType={setValue} />
        </div>
        <div className="li">
          <span>Left, then right</span>
          <Switch label="Left, then right" on={ex.unilateral} onChange={(unilateral) => set({ unilateral })} />
        </div>
        <p className="soft field-name">Works</p>
        <div className="tags" role="group" aria-label="Works">
          {[...new Set([...AREAS, ...ex.targets])].map((t) => (
            <button
              type="button"
              key={t}
              aria-pressed={ex.targets.includes(t)}
              onClick={() => set({ targets: ex.targets.includes(t) ? ex.targets.filter((x) => x !== t) : [...ex.targets, t] })}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="field">
          Cue
          <textarea rows={3} maxLength={160} value={ex.cue} placeholder="What to remember while doing it" onChange={(e) => set({ cue: e.target.value })} />
        </label>
        <label className="field">
          Harder version
          <span className="pick">
            <select value={ex.nextId ?? ''} onChange={(e) => set({ nextId: e.target.value || undefined })}>
              <option value="">None</option>
              {harder.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
            {Icon.down}
          </span>
        </label>
        {error && (
          <p className="tape" role="alert">
            {error}
          </p>
        )}
      </Page>
      <Mat hot top={canDelete ? <button onClick={() => setSheet('delete')}>Delete</button> : undefined}>
        <button onClick={() => void save()}>Save</button>
      </Mat>
      {sheet === 'leave' && (
        <Sheet
          title="Leave without saving?"
          text="Your changes will be lost."
          onClose={() => setSheet(null)}
          actions={[
            { label: 'Leave', tone: 'hot', onClick: onBack },
            { label: 'Keep editing', tone: 'cool', onClick: () => setSheet(null) },
          ]}
        />
      )}
      {sheet === 'delete' && (
        <Sheet
          title="Delete exercise?"
          text={`${usedIn ? `It also leaves ${usedIn} routine${usedIn === 1 ? '' : 's'}. ` : ''}Workouts in your log keep it.`}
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
