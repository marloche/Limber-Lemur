import { useEffect, useRef, useState } from 'react';
import { skillById, type Skill as SkillType } from '../content/skills';
import { db, getPrefs, getSkills, setFocus, setGoal, setPlace } from '../db/db';
import { useLive } from '../db/useLive';
import { goalText, low, nb } from '../logic/format';
import { nextGoal, placeOn, rungsOf } from '../logic/ladder';
import { go } from '../router';
import { Check, Foot, Lemur, Stepper, Top } from '../ui/parts';
import { Twig } from '../ui/wood';
import { AllSkills } from './AllSkills';
import { lastList } from './lists';
import { resumeLabel, useStart } from './useStart';

export function Skill({ id }: { id: string }) {
  const skill = skillById(id);
  return skill ? <Tree skill={skill} /> : <AllSkills />;
}

/** One skill as a tree: a branch per step, the easiest at the bottom and mine in the moonlight. */
function Tree({ skill }: { skill: SkillType }) {
  const data = useLive(async () => {
    const [skills, prefs, open] = await Promise.all([getSkills(), getPrefs(), db.active.get('current')]);
    return { row: skills.get(skill.id), prefs, open };
  }, [skill]);
  // For the next practice only; Settings holds what they start as.
  const [warm, setWarm] = useState<boolean>();
  const [cool, setCool] = useState<boolean>();
  const [looking, setLooking] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const { begin, sheet } = useStart(data?.open);

  const place = data ? placeOn(skill, data.row) : -1;
  const n = skill.rungs.length;
  const current = Math.min(place, n - 1); // with every step climbed, the last one is still there to practice
  const lit = place < 0 ? -1 : (looking ?? current);
  const list = useRef<HTMLOListElement>(null);
  const seen = useRef(false);
  useEffect(() => {
    if (!data) return;
    // The list runs from the hardest step down. A new skill opens at its easiest one.
    list.current?.children[n - 1 - Math.max(lit, 0)]?.scrollIntoView({ block: seen.current ? 'nearest' : lit < 0 ? 'end' : 'center' });
    seen.current = true;
  }, [data === undefined, lit, n, editing]);
  if (!data) return null;

  const { row, prefs, open } = data;
  const rungs = rungsOf(skill, row);
  const warmUp = warm ?? prefs.warmUp;
  const stretch = cool ?? prefs.stretch;
  const mine = open?.plan.skillId === skill.id ? open : null;

  async function moveTo(k: number) {
    await Promise.all([setPlace(skill.id, rungs[k].id), setFocus(skill.id)]);
    setLooking(null);
  }
  function tap(k: number) {
    setEditing(false);
    if (place < 0) void moveTo(k);
    else setLooking(k === current ? null : k);
  }

  function foot() {
    if (place < 0) return <Foot main="Start at the bottom" onMain={() => void moveTo(0)} />;
    if (looking !== null) {
      return (
        <Foot
          main="Move me to this step"
          onMain={() => void moveTo(looking)}
          small={[
            <button key="stay" onClick={() => setLooking(null)}>
              Stay on {rungs[current].name.length > 20 ? 'my step' : nb(low(rungs[current].name))}
            </button>,
          ]}
        />
      );
    }
    const rung = rungs[current];
    if (editing) {
      const unit = rung.kind === 'hold' ? 'Seconds' : 'Reps';
      return (
        <Foot main="Keep this goal" onMain={() => setEditing(false)}>
          <div className="goal">
            <span>Sets</span>
            <Stepper label="Sets" value={rung.sets} onStep={(d) => void setGoal(skill.id, rung.id, { sets: Math.min(10, Math.max(1, rung.sets + d)), goal: rung.goal })} />
          </div>
          <div className="goal">
            <span>
              {unit} each{rung.each ? ` ${rung.each}` : ''}
            </span>
            <Stepper label={unit} value={rung.goal} onStep={(d) => void setGoal(skill.id, rung.id, { sets: rung.sets, goal: nextGoal(rung.kind, rung.goal, d) })} />
          </div>
        </Foot>
      );
    }
    if (mine) return <Foot main={resumeLabel(mine)} onMain={() => go('practice')} />;
    return (
      <Foot
        main="Practice"
        onMain={() => begin({ skill, rung, options: { restSec: prefs.restSec, warmUp, stretch } })}
        small={[
          <button key="goal" aria-label={`Goal, ${goalText(rung)}. Change it`} onClick={() => setEditing(true)}>
            {goalText({ ...rung, each: undefined })}
          </button>,
          <Check key="warm" label="Warm-up" on={warmUp} onChange={setWarm} />,
          <Check key="cool" label="Stretch" on={stretch} onChange={setCool} />,
        ]}
      />
    );
  }

  return (
    <div className="app skill">
      <Top title={skill.name} onBack={() => go(lastList())} />
      {place < 0 && <p className="col ask">Tap the hardest step you can do.</p>}
      <main className="scroll">
        <ol className="tree col" ref={list} reversed>
          {rungs
            .map((r, k) => (
              <li key={r.id}>
                <button className="rung" data-lit={k === lit || undefined} data-later={(place >= 0 && k > place) || undefined} aria-current={k === current ? 'step' : undefined} onClick={() => tap(k)}>
                  <Twig from={13} to={7} tip seed={k} />
                  <span className={k === lit ? 'pic moonlit' : 'pic'}>
                    <Lemur pose={r.pose} />
                  </span>
                  <span>
                    <b>{nb(r.name)}</b>
                    <small>{k === lit ? r.cue : k < place ? 'Done' : goalText(r)}</small>
                    {k === lit && k !== current && <small className="soft">{k < place ? 'Done' : goalText(r)}</small>}
                  </span>
                </button>
              </li>
            ))
            .reverse()}
        </ol>
      </main>
      {foot()}
      {sheet}
    </div>
  );
}
