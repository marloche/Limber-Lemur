import { useMemo, useState } from 'react';
import { db } from '../db/db';
import { useLive } from '../db/useLive';
import { amount } from '../logic/format';
import { filterExercises } from '../logic/library';
import { go } from '../router';
import { CATEGORIES, type Category, type Exercise } from '../types';
import { CategoryPicker, Empty, Page, Rung } from '../ui/gym';
import { Icon } from '../ui/icons';
import { ExerciseForm } from './ExerciseForm';

interface Props {
  /** Picking an exercise for a routine instead of browsing. */
  onPick?: (e: Exercise) => void;
  onBack?: () => void;
}

export function Library({ onPick, onBack }: Props) {
  const exercises = useLive(() => db.exercises.toArray(), []);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [target, setTarget] = useState('');
  const [adding, setAdding] = useState(false);

  const targets = useMemo(() => [...new Set((exercises ?? []).flatMap((e) => e.targets))].sort(), [exercises]);
  const shown = useMemo(
    () => filterExercises(exercises ?? [], { query, category, target: target || null }),
    [exercises, query, category, target],
  );

  if (adding) return <ExerciseForm id="new" name={query} onBack={() => setAdding(false)} onDone={(e) => (e && onPick ? onPick(e) : setAdding(false))} />;

  // While picking, the form opens in place so the routine being edited isn't lost.
  const add = () => (onPick || query ? setAdding(true) : go('edit-exercise', 'new'));
  const groups = CATEGORIES.map((c) => ({ ...c, list: shown.filter((e) => e.category === c.id) })).filter((g) => g.list.length > 0);

  return (
    <Page
      title={onPick ? 'Add exercise' : 'Library'}
      foot={onPick ? 'none' : 'tabs'}
      onBack={onBack}
      action={
        <button className="ib" aria-label="New exercise" onClick={add}>
          {Icon.plus}
        </button>
      }
    >
      <label className="find">
        {Icon.search}
        <input type="search" placeholder="Search exercises" aria-label="Search exercises" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <CategoryPicker value={category} onPick={(c) => setCategory(category === c ? null : c)} />
      <div className="find-row">
        <span className="soft" role="status">
          {shown.length === 0 ? 'No matches' : `${shown.length} exercise${shown.length === 1 ? '' : 's'}`}
        </span>
        <span className="pick">
          <select aria-label="Target area" value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">Any area</option>
            {targets.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          {Icon.down}
        </span>
      </div>
      {exercises && shown.length === 0 && (
        <Empty size={140} title="No match" text={query ? `Nothing called “${query}”.` : 'Nothing in that category works that area.'}>
          <button className="plank" onClick={add}>
            Add it yourself
          </button>
        </Empty>
      )}
      {groups.map((g, i) => (
        <section key={g.id}>
          {i > 0 && <Rung />}
          <div className="grp">
            <h2 className="disp">{g.label}</h2>
            <span className="soft">{g.list.length}</span>
          </div>
          <ul>
            {g.list.map((e) => (
              <li key={e.id}>
                <button className="li" onClick={() => (onPick ? onPick(e) : go('exercise', e.id))}>
                  <b>{e.name}</b>
                  <span className="soft">
                    {amount(e.kind, (e.kind === 'reps' ? e.defaultReps : e.defaultSec) ?? 0)}
                    {e.unilateral ? ' a side' : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Page>
  );
}
