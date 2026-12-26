import { useState } from 'react';
import { skillById } from '../content/skills';
import { db, getSkills, newId, setPlace } from '../db/db';
import { useLive } from '../db/useLive';
import type { Plan } from '../engine/plan';
import { activeMs, toSets, type SessionState } from '../engine/session';
import { amount, low, nb } from '../logic/format';
import { placeId, placeOn, rungsOf, setsReached } from '../logic/ladder';
import { go } from '../router';
import type { Session } from '../types';
import { Icon } from '../ui/icons';
import { Foot, Scene, Sheet, StepButton } from '../ui/parts';

/** After the last step: check and fix the numbers, then save, and climb when every set reached the goal. */
export function Done({ plan, st }: { plan: Plan; st: SessionState }) {
  const { rung } = plan;
  const skill = skillById(plan.skillId);
  const rows = useLive(() => getSkills(), []);
  const [sets, setSets] = useState(() => toSets(st));
  const [open, setOpen] = useState<number | null>(() => {
    const short = sets.findIndex((s) => s.actual < rung.goal);
    return short < 0 ? null : short;
  });
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  if (!skill || !rows) return null;

  const row = rows.get(skill.id);
  const index = skill.rungs.findIndex((r) => r.id === rung.id);
  const next = rungsOf(skill, row)[index + 1];
  const hits = setsReached(sets, rung);
  const met = hits >= rung.sets;
  const top = index === skill.rungs.length - 1;
  const unit = rung.kind === 'hold' ? 'seconds' : 'reps';
  const goal = amount(rung.kind, rung.goal);
  const one = rung.sets === 1;

  function setActual(i: number, value: number) {
    const v = Number.isFinite(value) ? Math.min(9999, Math.max(0, Math.round(value))) : 0;
    setSets((all) => all.map((s, k) => (k === i ? { ...s, actual: v } : s)));
  }
  const setName = (i: number) => {
    const { side } = sets[i];
    return `Set ${side ? Math.floor(i / 2) + 1 : i + 1}${side ? (side === 'L' ? ' left' : ' right') : ''}`;
  };

  async function save(climb: boolean) {
    setSaving(true);
    const { id: skillId } = skill!;
    // Never down: I may have moved myself further up while this practice was waiting.
    const place = Math.max(placeOn(skill!, row), climb ? index + 1 : -1);
    const climbed = place > placeOn(skill!, row);
    const session: Session = {
      id: newId(),
      skillId,
      ...(climbed ? { climbedTo: placeId(skill!, place) } : {}),
      startedAt: st.startedAt,
      finishedAt: st.finishedAt ?? Date.now(),
      durationSec: Math.round(activeMs(st, Date.now()) / 1000),
      entries: [{ exerciseId: rung.id, name: rung.name, kind: rung.kind, sets }],
    };
    await db.transaction('rw', db.sessions, db.active, db.skills, async () => {
      await db.sessions.add(session);
      await db.active.delete('current');
      if (climbed) await setPlace(skillId, placeId(skill!, place));
    });
    if (climb && !top) go('skill', skillId);
    else go('log');
  }

  async function discard() {
    await db.active.delete('current');
    go('skill', plan.skillId);
  }

  const text = met
    ? top
      ? `That was the last step. ${skill.name} is yours.`
      : `${one ? 'Your set' : `All ${rung.sets} sets`} reached ${goal}. Next up: ${low(next.name)}.`
    : `${one ? `Reach ${goal}` : `${hits} of ${rung.sets} sets reached ${goal}. Get all ${rung.sets}`} and ${top ? 'the skill is yours' : 'the next step opens'}.`;

  return (
    <div className="app done">
      <button className="ib corner" aria-label="Throw this practice away" onClick={() => setAsking(true)}>
        {Icon.close}
      </button>
      <main className="scroll">
        <Scene pose={!met ? 'sit' : top ? skill.rungs[index].pose : next.pose} leaves={met} />
        <div className="say">
          <div aria-live="polite">
            <h1 className="h1">{met ? (top ? 'You have it!' : 'Goal met!') : 'Not yet'}</h1>
            <p>{nb(text)}</p>
          </div>
          <div className="sets">
            {sets.map((s, i) => (
              <button key={i} aria-label={`${setName(i)}: ${s.actual} ${unit}. Fix it`} aria-pressed={open === i} data-hit={s.actual >= rung.goal || undefined} onClick={() => setOpen(open === i ? null : i)}>
                {s.side && <small>{s.side}</small>}
                {s.actual}
              </button>
            ))}
          </div>
          {open === null ? (
            <p className="soft">Tap a number to fix it.</p>
          ) : (
            <div className="stepper">
              <StepButton label={`${setName(open)}: less`} onStep={() => setActual(open, sets[open].actual - 1)}>
                −
              </StepButton>
              <label>
                <input
                  type="number"
                  style={{ width: `${Math.max(2, String(sets[open].actual).length) + 0.8}ch` }}
                  inputMode="numeric"
                  min={0}
                  aria-label={`${setName(open)}, ${unit}`}
                  value={sets[open].actual}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setActual(open, e.target.valueAsNumber)}
                />
                {rung.kind === 'hold' && 's'}
              </label>
              <StepButton label={`${setName(open)}: more`} onStep={() => setActual(open, sets[open].actual + 1)}>
                +
              </StepButton>
            </div>
          )}
        </div>
      </main>
      <Foot
        main={!met || top ? 'Save' : next.name.length > 16 ? 'Climb to the next step' : `Climb to ${nb(low(next.name))}`}
        onMain={() => void save(met)}
        disabled={saving}
        small={
          met && !top
            ? [
                <button key="stay" disabled={saving} onClick={() => void save(false)}>
                  Save, but stay on this step
                </button>,
              ]
            : []
        }
      />
      {asking && (
        <Sheet
          title="Throw it away?"
          text={sets.length === 1 ? 'This set will not be in your log.' : `These ${rung.each ? 'numbers' : `${sets.length} sets`} will not be in your log.`}
          onClose={() => setAsking(false)}
          small={[{ label: 'Throw away', onClick: () => void discard() }]}
          main={{ label: 'Keep it', onClick: () => setAsking(false) }}
        />
      )}
    </div>
  );
}
