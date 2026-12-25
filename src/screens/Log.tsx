import { useState } from 'react';
import { RUNGS, skillById } from '../content/skills';
import { db, getSkills } from '../db/db';
import { useLive } from '../db/useLive';
import { amount, clock, dayOf, monthName, nb, plural, time } from '../logic/format';
import { perSet, rungsClimbed } from '../logic/ladder';
import { bests, perWeek } from '../logic/stats';
import { go } from '../router';
import { TOP, type Session, type SessionEntry } from '../types';
import { Empty, Page, Rung, Sheet } from '../ui/gym';
import { Icon } from '../ui/icons';

/** Practices per week as stacks of mats: one mat per practice. */
function WeekStacks({ weeks }: { weeks: { start: number; count: number }[] }) {
  const W = 196;
  const FLOOR = 74;
  const col = W / weeks.length;
  const max = Math.max(...weeks.map((w) => w.count));
  const mat = Math.min(12, 58 / Math.max(1, max));
  const last = weeks.length - 1;
  const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const label = (i: number) => (i === last ? 'this week' : `week of ${day(weeks[i].start)}`);
  const tallest = weeks.map((w) => w.count).lastIndexOf(max);
  return (
    <svg className="weeks" viewBox={`0 0 ${W} 96`} role="img" aria-label={`Practices per week: ${weeks.map((w, i) => `${label(i)} ${w.count}`).join(', ')}`}>
      {weeks.map((w, i) => (
        <g key={w.start}>
          <title>{`${label(i)}: ${w.count}`}</title>
          <rect x={i * col} width={col} height={FLOOR} fill="transparent" />
          {Array.from({ length: w.count }, (_, k) => (
            <rect key={k} x={i * col + 2} y={FLOOR - (k + 1) * mat} width={col - 4} height={Math.max(1, mat - 2)} rx={Math.min(2, mat / 4)} style={{ fill: 'var(--mat-top)' }} />
          ))}
          {w.count > 0 && (i === last || i === tallest) && (
            <text x={(i + 0.5) * col} y={FLOOR - w.count * mat - 4} textAnchor="middle" className="weeks-n">
              {w.count}
            </text>
          )}
        </g>
      ))}
      <path d={`M0 ${FLOOR + 1}H${W}`} style={{ stroke: 'var(--soft)' }} strokeWidth="1.5" />
      <text y="92">{day(weeks[0].start)}</text>
      <text x={W} y="92" textAnchor="end">
        this week
      </text>
    </svg>
  );
}

const setsText = (e: SessionEntry) => `${e.sets.map((x) => `${x.side ? `${x.side} ` : ''}${x.actual}`).join(', ')}${e.kind === 'hold' ? ' s' : ''}`;

const titleOf = (s: Session) => skillById(s.skillId)?.name ?? s.routineName ?? s.entries[0]?.name ?? 'Practice';

/** Rows shown before "See all". */
const FEW = 10;

export function Log() {
  const data = useLive(async () => {
    const [sessions, skills] = await Promise.all([db.sessions.orderBy('startedAt').reverse().toArray(), getSkills()]);
    return { sessions, climbed: rungsClimbed(skills) };
  }, []);
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [deleting, setDeleting] = useState<Session | null>(null);

  if (!data) return null;
  const { sessions, climbed } = data;
  if (sessions.length === 0) {
    return (
      <Page title="Log" foot="tabs">
        <Empty title="Nothing here yet" text="Practice a skill and save it. Your climbs and bests start here.">
          <button className="plank" onClick={() => go('/')}>
            Choose a skill
          </button>
        </Empty>
      </Page>
    );
  }

  const now = Date.now();
  const top = bests(sessions);
  return (
    <Page title="Log" foot="tabs">
      <div className="fact">
        <div>
          <b>{climbed}</b>
          <span>rung{climbed === 1 ? '' : 's'} climbed</span>
        </div>
        <div className="weeks-box">
          <span>practices a week</span>
          <WeekStacks weeks={perWeek(sessions, now)} />
        </div>
      </div>
      <Rung />
      <div className="grp">
        <h2 className="disp">History</h2>
        <span className="soft">{monthName(sessions[0].startedAt, now)}</span>
      </div>
      <ul>
        {sessions.slice(0, all ? undefined : FEW).map((s, i) => {
          const isOpen = open === s.id;
          const month = monthName(s.startedAt, now);
          const one = s.skillId ? s.entries[0] : undefined;
          return (
            <li key={s.id}>
              {i > 0 && month !== monthName(sessions[i - 1].startedAt, now) && <h3 className="soft month">{month}</h3>}
              <button className="li" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
                <span>
                  <b>{titleOf(s)}</b>
                  <small>
                    {one ? nb(one.name) : plural(s.entries.length, 'exercise')}, <span className="day">{dayOf(s.startedAt)}</span>
                  </small>
                  {s.climbedTo && (
                    <small className="climbed">
                      <i />
                      {s.climbedTo === TOP ? 'Top rung climbed' : `To ${nb(RUNGS.get(s.climbedTo)?.name ?? 'the next rung')}`}
                    </small>
                  )}
                </span>
                <span className="v">{one ? `${perSet(one.sets).join(', ')}${one.kind === 'hold' ? ' s' : ''}` : clock(s.durationSec)}</span>
                {isOpen ? Icon.up : Icon.down}
              </button>
              {isOpen && (
                <div className="log-open">
                  <dl>
                    {s.entries.map((e, j) => (
                      <div key={`${e.exerciseId}-${j}`}>
                        <dt className="soft">{e.name}</dt>
                        <dd>{setsText(e)}</dd>
                      </div>
                    ))}
                    <div>
                      <dt className="soft">At {time(s.startedAt)}</dt>
                      <dd>took {clock(s.durationSec)}</dd>
                    </div>
                  </dl>
                  <button className="txt" onClick={() => setDeleting(s)}>
                    Delete this one
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {sessions.length > FEW && (
        <button className="txt" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'See fewer' : `See all ${sessions.length}`}
        </button>
      )}
      {top.length > 0 && (
        <>
          <Rung />
          <div className="grp">
            <h2 className="disp">Bests</h2>
          </div>
          <ul>
            {top.map((b) => (
              <li key={b.id} className="li">
                <b>{b.name}</b>
                <span className="v">{amount(b.kind, b.value)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {deleting && (
        <Sheet
          title="Delete it?"
          text={`${titleOf(deleting)}, ${dayOf(deleting.startedAt)}, ${time(deleting.startedAt)}. It leaves your weeks and bests too, for good. Your ladders stay as they are.`}
          onClose={() => setDeleting(null)}
          actions={[
            { label: 'Delete it', tone: 'hot', onClick: () => void db.sessions.delete(deleting.id).then(() => setDeleting(null)) },
            { label: 'Keep it', tone: 'cool', onClick: () => setDeleting(null) },
          ]}
        />
      )}
    </Page>
  );
}
