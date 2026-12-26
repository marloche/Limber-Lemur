import { useState, type ReactNode } from 'react';
import { skillById, type Rung, type Skill } from '../content/skills';
import { db, setFocus, type ActiveRow } from '../db/db';
import { buildSteps, makePlan, type PlanOptions } from '../engine/plan';
import { comingSet, currentStep, startSession } from '../engine/session';
import { low } from '../logic/format';
import { unlockAudio } from '../player/audio';
import { go } from '../router';
import { Sheet } from '../ui/parts';

/** "set 2 of 3" */
function whereAt({ plan, state }: ActiveRow): string {
  const { type } = currentStep(state);
  if (type === 'warm') return 'the warm-up';
  if (type === 'cool') return 'the stretches';
  const { sets } = plan.rung;
  return `set ${comingSet(state)?.set ?? sets} of ${sets}`;
}

/** What the button says that goes back to an open practice. */
export function resumeLabel(open: ActiveRow): string {
  return open.state.status === 'finished' ? 'Check and save' : `Resume ${whereAt(open).replace('the ', '')}`;
}

interface Wanted {
  skill: Skill;
  rung: Rung;
  options: PlanOptions;
}

/** Starts a practice. When one of another skill is still open, it asks first. */
export function useStart(open: ActiveRow | undefined): { begin: (w: Wanted) => void; sheet: ReactNode } {
  const [asking, setAsking] = useState<Wanted | null>(null);

  async function start({ skill, rung, options }: Wanted) {
    const plan = makePlan(skill, rung, options);
    const next: ActiveRow = { id: 'current', plan, state: startSession(buildSteps(plan), Date.now()) };
    await Promise.all([db.active.put(next), setFocus(skill.id)]);
    go('practice');
  }

  function begin(w: Wanted) {
    unlockAudio(); // iOS only lets sound start inside a tap
    if (open?.plan.skillId === w.skill.id) go('practice');
    else if (open) setAsking(w);
    else void start(w);
  }

  if (!asking || !open) return { begin, sheet: null };
  const other = low(skillById(open.plan.skillId)?.name ?? open.plan.rung.name);
  const mine = low(asking.skill.name);
  const unsaved = open.state.status === 'finished';
  const sheet = (
    <Sheet
      title="Start a new one?"
      text={`Your ${other} practice ${unsaved ? "isn't saved yet" : `is still open, at ${whereAt(open)}`}. Starting ${mine} throws it away.`}
      onClose={() => setAsking(null)}
      small={[
        { label: 'Not now', onClick: () => setAsking(null) },
        { label: mine.length > 11 ? 'Start this one' : `Start ${mine}`, onClick: () => void start(asking) },
      ]}
      main={{ label: unsaved ? 'Check and save it' : other.length > 18 ? 'Finish that one' : `Finish ${other}`, onClick: () => go('practice') }}
    />
  );
  return { begin, sheet };
}
