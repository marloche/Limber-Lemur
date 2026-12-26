import { useLayoutEffect, useRef, useState } from 'react';
import { LEVELS, SKILLS, type Level, type Skill } from '../content/skills';
import { getSkills } from '../db/db';
import { useLive } from '../db/useLive';
import { nb, plural } from '../logic/format';
import { placeOn } from '../logic/ladder';
import { go } from '../router';
import { Lemur, Top } from '../ui/parts';
import { setList } from './lists';

/** Where I was in the list, for when I come back from a skill. */
let scrolled = 0;

function Perch({ skill, place }: { skill: Skill; place: number }) {
  const n = skill.rungs.length;
  return (
    <button className="perch" onClick={() => go('skill', skill.id)}>
      <Lemur pose={skill.rungs[n - 1].pose} />
      <i />
      <b>{nb(skill.name)}</b>
      <small>{place < 0 ? plural(n, 'step') : place >= n ? 'Done' : `Step ${place + 1} of ${n}`}</small>
    </button>
  );
}

export function AllSkills() {
  setList('all');
  const rows = useLive(() => getSkills(), []);
  const box = useRef<HTMLElement>(null);
  const heads = useRef(new Map<Level, HTMLElement>());
  const [level, setLevel] = useState<Level>(1);

  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = scrolled;
  }, [rows === undefined]);
  if (!rows) return null;

  function onScroll() {
    const el = box.current!;
    scrolled = el.scrollTop;
    const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    const top = el.getBoundingClientRect().top + 60;
    const passed = LEVELS.filter((l) => heads.current.get(l.level)!.getBoundingClientRect().top <= top);
    setLevel(atEnd ? LEVELS.at(-1)!.level : (passed.at(-1)?.level ?? 1));
  }

  return (
    <div className="app all">
      <Top title="All skills" onBack={() => go('/')} />
      <main className="scroll" ref={box} onScroll={onScroll}>
        {LEVELS.map((l) => (
          <section key={l.level} className="col">
            <h2
              ref={(el) => {
                if (el) heads.current.set(l.level, el);
              }}
            >
              {l.name}
            </h2>
            <div className="perches">
              {SKILLS.filter((s) => s.level === l.level).map((s) => (
                <Perch key={s.id} skill={s} place={placeOn(s, rows.get(s.id))} />
              ))}
            </div>
          </section>
        ))}
      </main>
      <nav className="foot" aria-label="Go to a level">
        <div className="small">
          {LEVELS.map((l) => (
            <button
              key={l.level}
              aria-current={l.level === level || undefined}
              onClick={() => heads.current.get(l.level)!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
            >
              {l.name}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
