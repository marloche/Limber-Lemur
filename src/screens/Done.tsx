import { useState } from 'react';
import { skillById } from '../content/skills';
import { db, getSkills, newId, setPlace } from '../db/db';
import { useLive } from '../db/useLive';
import type { Plan } from '../engine/plan';
import { activeMs, toSets, type SessionState } from '../engine/session';
import { amount, goalText } from '../logic/format';
import { placeId, placeOn, rungsOf, setsReached } from '../logic/ladder';
import { go } from '../router';
import type { Session } from '../types';
import { Ladder, Mat, Page, Pegs, Rung, rungVars, Sheet } from '../ui/gym';
import { Sitter, SkillFigure } from '../ui/Lemur';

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

  return (
    <>
      <Page title="Practice done" foot="mat">
        <div className="did">
          <b>{rung.name}</b>
          <p className="soft">
            {skill.name}, goal {goalText(rung)}
          </p>
          <div className="sets">
            {sets.map((s, i) =>
              open === i ? (
                <input
                  key={i}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  aria-label={`${setName(i)}, ${unit}`}
                  value={s.actual}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setActual(i, e.target.valueAsNumber)}
                />
              ) : (
                <button key={i} aria-label={`${setName(i)}: ${s.actual} ${unit}`} data-less={s.actual < rung.goal || undefined} onClick={() => setOpen(i)}>
                  {s.side && <small>{s.side}</small>}
                  {s.actual}
                </button>
              ),
            )}
            {open !== null && <Pegs bare label={setName(open)} value={sets[open].actual} onStep={(d) => setActual(open, sets[open].actual + d)} />}
          </div>
          <p className="soft tip">Tap a number that's wrong to fix it.</p>
        </div>
        <Rung />
        <div aria-live="polite">
          <h2 className="disp verdict">{met ? (top ? 'You have it!' : 'Goal met!') : 'Not yet'}</h2>
          <p>
            {!met
              ? `${rung.sets === 1 ? `Reach ${goal}` : `${hits} of ${rung.sets} sets reached ${goal}. Get all ${rung.sets}`} and ${top ? 'the skill is yours' : 'the next rung opens'}.`
              : top
                ? `That was the top rung. ${skill.name} is yours.`
                : `${rung.sets === 1 ? 'Your set' : `All ${rung.sets} sets`} reached ${goal}. The next rung is ready.`}
          </p>
        </div>
        {!met ? (
          <div className="done-sit">
            <Sitter size={150} />
            <Rung />
          </div>
        ) : top ? (
          <div className="done-top">
            <SkillFigure id={skill.id} size={170} />
          </div>
        ) : (
          <div className="done-ladder">
            <Ladder rungs={3} place={1} lemur="climbing">
              <p className="label" style={rungVars(1)}>
                <b>{next.name}</b>
                <span>{goalText(next)}</span>
              </p>
              <p className="label" style={rungVars(0)}>
                <b>{rung.name}</b>
                <span className="soft">climbed</span>
              </p>
            </Ladder>
          </div>
        )}
      </Page>
      <Mat
        hot
        top={[
          <button key="no" onClick={() => setAsking(true)}>
            Discard
          </button>,
          ...(met && !top
            ? [
                <button key="stay" disabled={saving} onClick={() => void save(false)}>
                  Save, stay here
                </button>,
              ]
            : []),
        ]}
      >
        <button disabled={saving} onClick={() => void save(met)}>
          {met && !top ? 'Climb' : 'Save'}
        </button>
      </Mat>
      {asking && (
        <Sheet
          title="Discard practice?"
          text="It won't be logged."
          onClose={() => setAsking(false)}
          actions={[
            { label: 'Discard it', tone: 'hot', onClick: () => void discard() },
            { label: 'Keep it', tone: 'cool', onClick: () => setAsking(false) },
          ]}
        />
      )}
    </>
  );
}
