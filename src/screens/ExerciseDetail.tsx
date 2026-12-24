import { db } from '../db/db';
import { useLive } from '../db/useLive';
import { amount } from '../logic/format';
import { progressionChain } from '../logic/library';
import { go } from '../router';
import { CATEGORIES } from '../types';
import { CategoryIcon, Icon } from '../ui/icons';

export function ExerciseDetail({ id }: { id: string }) {
  const all = useLive(() => db.exercises.toArray(), []);
  if (!all) return null;
  const ex = all.find((e) => e.id === id);

  const back = (
    <button className="btn btn-ghost btn-back" onClick={() => go('library')}>
      {Icon.back} Library
    </button>
  );

  if (!ex) {
    return (
      <>
        {back}
        <p>This exercise doesn't exist anymore.</p>
      </>
    );
  }

  const chain = progressionChain(ex.id, all);
  const label = CATEGORIES.find((c) => c.id === ex.category)?.label;

  return (
    <>
      {back}
      <div className="detail-head">
        <span className={`cat-icon cat-${ex.category}`}>
          <CategoryIcon category={ex.category} />
        </span>
        <h1>{ex.name}</h1>
      </div>
      <p className="cue-large">{ex.cue}</p>
      <dl className="facts">
        <div>
          <dt>Category</dt>
          <dd>{label}</dd>
        </div>
        <div>
          <dt>Default</dt>
          <dd>
            {amount(ex.kind, (ex.kind === 'reps' ? ex.defaultReps : ex.defaultSec) ?? 0)}
            {ex.unilateral ? ' per side' : ''}
          </dd>
        </div>
        <div>
          <dt>Targets</dt>
          <dd>{ex.targets.join(', ')}</dd>
        </div>
      </dl>
      {chain.length > 1 && (
        <section>
          <h2>Progression</h2>
          <ol className="chain">
            {chain.map((c) => (
              <li key={c.id}>
                {c.id === ex.id ? (
                  <span className="chain-item" aria-current="step">
                    {c.name}
                  </span>
                ) : (
                  <button className="chain-item" onClick={() => go('exercise', c.id)}>
                    {c.name}
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
