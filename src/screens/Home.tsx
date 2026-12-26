import { useState, type ReactNode } from 'react';
import { SKILLS, skillById, type Skill } from '../content/skills';
import { db, getFocus, getPrefs, getSkills, setFocus } from '../db/db';
import { useLive } from '../db/useLive';
import { low, nb } from '../logic/format';
import { placeOn, rungsOf } from '../logic/ladder';
import { suggest, type Pick } from '../logic/pick';
import { go } from '../router';
import { Icon } from '../ui/icons';
import { InstallHint } from '../ui/InstallHint';
import { Foot, Lemur, Scene } from '../ui/parts';
import { TabBar } from '../ui/TabBar';
import { Branch } from '../ui/wood';
import { setList } from './lists';
import { resumeLabel, useStart } from './useStart';

/** The skill I'm on, in front of the moon. The others I've started sit on the branch below. */
export function Home({ notice }: { notice: ReactNode }) {
  setList('/');
  const data = useLive(async () => {
    const [rows, prefs, open, sessions, focus] = await Promise.all([getSkills(), getPrefs(), db.active.get('current'), db.sessions.orderBy('startedAt').reverse().toArray(), getFocus()]);
    return { rows, prefs, open, sessions, focus };
  }, []);
  const [chosen, setChosen] = useState<string>();
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [turn, setTurn] = useState(0);
  const { begin, sheet } = useStart(data?.open);
  if (!data) return null;

  const { rows, prefs, open, sessions, focus } = data;
  const place = (s: Skill) => placeOn(s, rows.get(s.id));
  const started = SKILLS.filter((s) => place(s) >= 0);
  const last = sessions.find((s) => started.some((k) => k.id === s.skillId))?.skillId;
  const pick = picks?.[turn % picks.length];
  // An open practice comes first, unless I tapped another lemur just now.
  const now = [chosen, open?.plan.skillId, focus, last].map(skillById).find((s) => s && (place(s) >= 0 || s.id === open?.plan.skillId)) ?? started[0];
  const skill = pick?.skill ?? now;

  function suggestOne() {
    setPicks(suggest(rows, sessions, Date.now()));
    setTurn(0);
  }
  function show(s: Skill) {
    setChosen(s.id);
    void setFocus(s.id);
  }

  let pose: Parameters<typeof Scene>[0]['pose'] = 'sit';
  let step = '';
  let main = { label: `See all ${SKILLS.length} skills`, go: () => go('all') };
  if (skill) {
    const rungs = rungsOf(skill, rows.get(skill.id));
    const n = rungs.length;
    const at = place(skill);
    const rung = rungs[Math.min(Math.max(at, 0), n - 1)];
    const mine = open?.plan.skillId === skill.id;
    pose = at < 0 ? rungs[n - 1].pose : rung.pose;
    step = at < 0 ? `${n} steps, not started` : at >= n ? `All ${n} steps climbed` : `Step ${at + 1} of ${n}: ${low(rung.name)}`;
    const begins = { label: 'Practice', go: () => begin({ skill, rung, options: prefs }) };
    main = mine ? { label: resumeLabel(open), go: () => go('practice') } : at < 0 ? { label: 'Find my step', go: () => go('skill', skill.id) } : begins;
  }
  const others = started.filter((s) => s !== skill);
  const see = skill && (() => go('skill', skill.id));

  return (
    <div className="app home">
      <main className="scroll">
        {notice ?? <InstallHint />}
        <Scene pose={pose} onClick={see} />
        <div className="say">
          {skill && <h1 className="sr-only">Limber-Lemur</h1>}
          {skill ? (
            <button className="hero" onClick={see} aria-label={`${skill.name}. ${step}. See every step`}>
              <b className="h1" data-long={skill.name.length > 15 || undefined}>
                {nb(skill.name)}
              </b>
              <span>
                {nb(step)} {Icon.more}
              </span>
            </button>
          ) : (
            <>
              <h1 className="h1">Which skill first?</h1>
              <p>Pick anything you want to learn. You can work on as many as you like.</p>
            </>
          )}
          {pick && <p className="soft">{pick.why}</p>}
        </div>
        {!pick && others.length > 0 && (
          <nav className="mine" aria-label="Skills I've started">
            <Branch />
            <ul>
              {others.map((s) => (
                <li key={s.id}>
                  <button aria-label={`Show ${s.name}`} title={s.name} onClick={() => show(s)}>
                    <Lemur pose={s.rungs[Math.min(place(s), s.rungs.length - 1)].pose} />
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </main>
      <Foot
        main={main.label}
        onMain={main.go}
        small={
          pick
            ? [
                <button key="no" onClick={() => setPicks(null)}>
                  Go back
                </button>,
                <button key="more" onClick={() => setTurn(turn + 1)}>
                  Another one
                </button>,
              ]
            : [
                ...(skill
                  ? [
                      <button key="all" onClick={() => go('all')}>
                        All {SKILLS.length} skills
                      </button>,
                    ]
                  : []),
                <button key="pick" onClick={suggestOne}>
                  Pick for me
                </button>,
              ]
        }
      />
      <TabBar current="skills" />
      {sheet}
    </div>
  );
}
