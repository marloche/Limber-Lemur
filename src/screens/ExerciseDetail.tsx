import { db } from '../db/db';
import { useLive } from '../db/useLive';
import { amount } from '../logic/format';
import { progressionChain } from '../logic/library';
import { go } from '../router';
import { CATEGORIES } from '../types';
import { Empty, Page, Rung } from '../ui/gym';
import { Icon } from '../ui/icons';
import { Athlete } from '../ui/Lemur';

export function ExerciseDetail({ id }: { id: string }) {
  const all = useLive(() => db.exercises.toArray(), []);
  const ex = all?.find((e) => e.id === id);
  const back = () => go('library');

  if (!ex) {
    return (
      <Page title="Exercise" foot="tabs" onBack={back}>
        {all && (
          <Empty title="That one's gone" text="This exercise was deleted. Workouts you did with it are still in your log.">
            <button className="plank" onClick={back}>
              Back to the library
            </button>
          </Empty>
        )}
      </Page>
    );
  }

  const chain = progressionChain(ex.id, all!).reverse(); // hardest on top
  return (
    <Page
      title="Exercise"
      foot="tabs"
      onBack={back}
      action={
        <button className="ib" aria-label="Edit exercise" onClick={() => go('edit-exercise', ex.id)}>
          {Icon.pen}
        </button>
      }
    >
      <div className="ex-top">
        <span className="soft">{CATEGORIES.find((c) => c.id === ex.category)?.label}</span>
        <Athlete category={ex.category} size={110} />
      </div>
      <Rung />
      <h2 className="disp ex-name">{ex.name}</h2>
      <p className="ex-cue">{ex.cue}</p>
      <p className="soft">
        Usually {amount(ex.kind, (ex.kind === 'reps' ? ex.defaultReps : ex.defaultSec) ?? 0)}
        {ex.unilateral ? ' a side' : ''}.{ex.targets.length > 0 && ` Works ${ex.targets.join(', ')}.`}
      </p>
      {chain.length > 1 && (
        <>
          <div className="grp">
            <h3 className="disp">Getting harder</h3>
          </div>
          <div className="box" aria-hidden="true" />
          <ol className="tiers" reversed>
            {chain.map((c, i) => (
              <li key={c.id}>
                <button
                  className="tier"
                  style={{ width: `min(100%, ${206 + i * 24}px)` }}
                  aria-current={c.id === ex.id ? 'step' : undefined}
                  onClick={() => go('exercise', c.id)}
                >
                  {c.name}
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </Page>
  );
}
