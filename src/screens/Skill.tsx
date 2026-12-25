import { useState } from 'react';
import { skillById, type Skill as SkillType } from '../content/skills';
import { db, getPrefs, getSkills, setGoal, setPlace, type ActiveRow } from '../db/db';
import { useLive } from '../db/useLive';
import { buildSteps, makePlan } from '../engine/plan';
import { startSession } from '../engine/session';
import { amount, goalText } from '../logic/format';
import { nextGoal, placeOn, rungsOf } from '../logic/ladder';
import { bests } from '../logic/stats';
import { unlockAudio } from '../player/audio';
import { go } from '../router';
import { Ladder, Mat, Pegs, rungVars, Sheet, Tick } from '../ui/gym';
import { Icon } from '../ui/icons';
import { SkillFigure } from '../ui/Lemur';
import { Skills } from './Skills';

export function Skill({ id }: { id: string }) {
  const skill = skillById(id);
  return skill ? <Page skill={skill} /> : <Skills />;
}

function Page({ skill }: { skill: SkillType }) {
  const data = useLive(async () => {
    const [skills, prefs, active, sessions] = await Promise.all([getSkills(), getPrefs(), db.active.get('current'), db.sessions.toArray()]);
    return { row: skills.get(skill.id), prefs, active, best: new Map(bests(sessions).map((b) => [b.id, b])) };
  }, [skill]);
  // For the next practice only; Settings holds what they start as.
  const [warm, setWarm] = useState<boolean>();
  const [cool, setCool] = useState<boolean>();
  const [open, setOpen] = useState<number | null>(null);
  const [replacing, setReplacing] = useState(false);
  if (!data) return null;

  const { row, prefs, active, best } = data;
  const rungs = rungsOf(skill, row);
  const n = rungs.length;
  const place = placeOn(skill, row);
  const current = Math.min(place, n - 1); // with every rung climbed, the top one is still there to practice
  const warmUp = warm ?? prefs.warmUp;
  const stretch = cool ?? prefs.stretch;
  const mine = active?.plan.skillId === skill.id;

  async function start() {
    const now = Date.now();
    const plan = makePlan(skill, rungs[current], { restSec: prefs.restSec, warmUp, stretch });
    const next: ActiveRow = { id: 'current', plan, state: startSession(buildSteps(plan), now) };
    await db.active.put(next);
    go('practice');
  }

  function practice() {
    unlockAudio(); // iOS only lets sound start inside a tap
    setOpen(null);
    if (mine) go('practice');
    else if (active) setReplacing(true);
    else void start();
  }

  const shown = open === null ? null : rungs[open];
  return (
    <>
      <main className="sk" data-new={place < 0 || undefined}>
        <button className="ib" aria-label="Back to skills" onClick={() => go('/')}>
          {Icon.back}
        </button>
        <header className="sk-head">
          <h1 className="disp">{skill.name}</h1>
          <SkillFigure id={skill.id} size={96} />
        </header>
        <Ladder rungs={n} place={place} lemur={place < 0 ? 'ground' : 'climbing'}>
          <ol className="labels" reversed>
            {rungs
              .map((r, k) => {
                const b = best.get(r.id);
                const note = k < place ? ', climbed' : k === place && b ? `, best ${amount(r.kind, b.value)}` : '';
                return (
                  <li key={r.id} style={rungVars(k)}>
                    <button className="label" data-far={(place >= 0 && k > place) || undefined} aria-current={k === place ? 'step' : undefined} onClick={() => setOpen(k)}>
                      <b>{r.name}</b>
                      <span>
                        {goalText(r)}
                        {note}
                      </span>
                    </button>
                  </li>
                );
              })
              .reverse()}
          </ol>
        </Ladder>
      </main>
      {place < 0 ? (
        <p className="tape sk-ask">
          <b>Which one can you already do?</b> Tap the highest. Not sure? Tap the bottom one.
        </p>
      ) : (
        <Mat
          hot
          top={
            mine
              ? undefined
              : [<Tick key="w" label="Warm-up" on={warmUp} onChange={setWarm} />, <Tick key="s" label="Stretch" on={stretch} onChange={setCool} />]
          }
        >
          <button onClick={practice}>{mine ? 'Resume' : 'Practice'}</button>
        </Mat>
      )}
      {shown && open !== null && (
        <Sheet
          title={shown.name}
          text={shown.cue}
          onClose={() => setOpen(null)}
          actions={[
            open === current
              ? { label: mine ? 'Resume' : 'Practice', tone: 'hot', onClick: practice }
              : { label: place < 0 ? 'Start here' : 'Move me here', tone: 'hot', onClick: () => void setPlace(skill.id, shown.id).then(() => setOpen(null)) },
            { label: 'Close', tone: 'cool', onClick: () => setOpen(null) },
          ]}
        >
          <div className="goal">
            <span>Sets</span>
            <Pegs label="Sets" value={shown.sets} onStep={(d) => void setGoal(skill.id, shown.id, { sets: Math.min(10, Math.max(1, shown.sets + d)), goal: shown.goal })} />
          </div>
          <div className="goal">
            <span>
              Goal, {shown.kind === 'hold' ? 'seconds' : 'reps'}
              {shown.each ? ' a side' : ''}
            </span>
            <Pegs label="Goal" value={shown.goal} onStep={(d) => void setGoal(skill.id, shown.id, { sets: shown.sets, goal: nextGoal(shown.kind, shown.goal, d) })} />
          </div>
        </Sheet>
      )}
      {replacing && active && (
        <Sheet
          title="Start a new one?"
          text={`${skillById(active.plan.skillId)?.name ?? 'Another practice'} ${active.state.status === 'finished' ? "isn't saved yet" : 'is still in progress'}. Starting this one discards it.`}
          onClose={() => setReplacing(false)}
          actions={[
            { label: 'Discard and start', tone: 'hot', onClick: () => void start() },
            { label: 'Go to that one', tone: 'dull', onClick: () => go('practice') },
            { label: 'Not now', tone: 'cool', onClick: () => setReplacing(false) },
          ]}
        />
      )}
    </>
  );
}
