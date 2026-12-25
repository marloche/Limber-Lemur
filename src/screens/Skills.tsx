import { useState } from 'react';
import { GEAR, SKILLS, type Skill } from '../content/skills';
import { db, getSkills } from '../db/db';
import { useLive } from '../db/useLive';
import { nb } from '../logic/format';
import { placeOn } from '../logic/ladder';
import { suggest, type Pick } from '../logic/pick';
import { go } from '../router';
import { Page, Rung, Sheet } from '../ui/gym';
import { InstallHint } from '../ui/InstallHint';
import { SkillFigure } from '../ui/Lemur';

/** One skill between two uprights: a small ladder with a rung per step, lit when climbed. */
function Bay({ skill, place }: { skill: Skill; place: number }) {
  const n = skill.rungs.length;
  const state = place < 0 ? 'Not started' : place >= n ? 'All rungs climbed' : skill.rungs[place].name;
  return (
    <button className="bay" aria-label={`${skill.name}. ${place < 0 || place >= n ? state : `${place} of ${n} rungs climbed. Now ${state}`}`} onClick={() => go('skill', skill.id)}>
      <SkillFigure id={skill.id} size={82} />
      {skill.rungs.map((r, k) => (
        <i key={r.id} className={n - 1 - k < place ? 'lit' : undefined} />
      ))}
      <span className="bay-say">
        <span className="disp" data-long={skill.name.length > 14 || undefined}>
          {skill.name}
        </span>
        <span className="soft">{nb(state)}</span>
      </span>
    </button>
  );
}

export function Skills() {
  const rows = useLive(() => getSkills(), []);
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [turn, setTurn] = useState(0);
  if (!rows) return null;

  async function pick() {
    setPicks(suggest(rows!, await db.sessions.toArray(), Date.now()));
    setTurn(0);
  }

  const places = new Map(SKILLS.map((s) => [s.id, placeOn(s, rows.get(s.id))]));
  const fresh = [...places.values()].every((p) => p < 0);
  const chosen = picks?.[turn % picks.length];
  return (
    <Page
      title="Skills"
      foot="tabs"
      action={
        <button className="txt" onClick={() => void pick()}>
          Pick for me
        </button>
      }
    >
      <InstallHint />
      {fresh && (
        <p className="tape">
          <b>Tap a skill you want.</b> Then tap the rung you can already do.
        </p>
      )}
      {GEAR.map((gear, i) => (
        <section key={gear}>
          {i > 0 && <Rung />}
          <h2 className="disp gear">{gear}</h2>
          <Rung />
          <div className="bays">
            {SKILLS.filter((s) => s.gear === gear).map((s) => (
              <Bay key={s.id} skill={s} place={places.get(s.id)!} />
            ))}
          </div>
        </section>
      ))}
      {chosen && (
        <Sheet
          title={chosen.skill.name}
          text={chosen.why}
          art={<SkillFigure id={chosen.skill.id} size={96} />}
          onClose={() => setPicks(null)}
          actions={[
            { label: 'Go', tone: 'hot', onClick: () => go('skill', chosen.skill.id) },
            { label: 'Another one', tone: 'dull', onClick: () => setTurn(turn + 1) },
            { label: "I'll choose", tone: 'cool', onClick: () => setPicks(null) },
          ]}
        />
      )}
    </Page>
  );
}
