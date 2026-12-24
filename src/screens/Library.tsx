import { useMemo, useState } from 'react';
import { db } from '../db/db';
import { useLive } from '../db/useLive';
import { amount } from '../logic/format';
import { filterExercises } from '../logic/library';
import { go } from '../router';
import { CATEGORIES, type Category } from '../types';
import { CategoryIcon, Icon } from '../ui/icons';

export function Library() {
  const exercises = useLive(() => db.exercises.toArray(), []);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [target, setTarget] = useState('');

  const targets = useMemo(() => [...new Set((exercises ?? []).flatMap((e) => e.targets))].sort(), [exercises]);
  const shown = useMemo(
    () => filterExercises(exercises ?? [], { query, category, target: target || null }),
    [exercises, query, category, target],
  );

  return (
    <>
      <h1>Library</h1>
      <div className="search">
        {Icon.search}
        <input
          type="search"
          placeholder="Search exercises"
          aria-label="Search exercises"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="chips" role="group" aria-label="Category">
        <button className="chip" aria-pressed={category === null} onClick={() => setCategory(null)}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            className="chip"
            aria-pressed={category === c.id}
            onClick={() => setCategory(category === c.id ? null : c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>
      <label className="field-inline">
        <span>Target</span>
        <select value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value="">Any area</option>
          {targets.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>

      <p className="meta" aria-live="polite">
        {shown.length} exercise{shown.length === 1 ? '' : 's'}
      </p>
      <ul className="list">
        {shown.map((e) => (
          <li key={e.id}>
            <button className="row" onClick={() => go('exercise', e.id)}>
              <span className={`cat-icon cat-${e.category}`}>
                <CategoryIcon category={e.category} />
              </span>
              <span className="row-text">
                <span className="row-title">{e.name}</span>
                <span className="meta">
                  {amount(e.kind, (e.kind === 'reps' ? e.defaultReps : e.defaultSec) ?? 0)}
                  {e.unilateral ? ' · per side' : ''} · {e.targets.join(', ')}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
