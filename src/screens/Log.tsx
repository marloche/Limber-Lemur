import { useState, type ReactNode } from 'react';
import { RUNGS, skillById } from '../content/skills';
import { db, getSkills } from '../db/db';
import { useLive } from '../db/useLive';
import { amount, clock, day, dayOf, low, monthName, nb, plural, time } from '../logic/format';
import { perSet, rungsClimbed } from '../logic/ladder';
import { bests, perWeek } from '../logic/stats';
import { go } from '../router';
import { TOP, type Session, type SessionEntry } from '../types';
import { Foot, Scene, Sheet, Thumb, Top } from '../ui/parts';
import type { PoseId } from '../ui/poses';
import { TabBar } from '../ui/TabBar';

/** Practices per week. This week is amber. */
function WeekBars({ weeks }: { weeks: { start: number; count: number }[] }) {
  const last = weeks.length - 1;
  const counts = weeks.map((w) => w.count);
  const max = Math.max(...counts);
  const tallest = counts.lastIndexOf(max);
  const unit = Math.min(14, 56 / Math.max(1, max));
  const label = (i: number) => (i === last ? 'this week' : `week of ${day(weeks[i].start)}`);
  return (
    <svg className="weeks" viewBox="0 0 190 104" role="img" aria-label={`Practices per week: ${weeks.map((w, i) => `${label(i)} ${w.count}`).join(', ')}`}>
      {weeks.map((w, i) => (
        <g key={w.start}>
          <title>{`${label(i)}: ${w.count}`}</title>
          <rect x={i * 24 - 2} width="24" height="80" fill="transparent" />
          {w.count > 0 && <rect className={i === last ? 'bar this' : 'bar'} x={i * 24 + 1} y={80 - w.count * unit} width="18" height={w.count * unit} rx={Math.min(4, (w.count * unit) / 2)} />}
          {w.count > 0 && (i === last || i === tallest) && (
            <text className="n" x={i * 24 + 10} y={75 - w.count * unit} textAnchor="middle">
              {w.count}
            </text>
          )}
        </g>
      ))}
      <path d="M0 81H190" />
      <text x="0" y="101">
        {day(weeks[0].start)}
      </text>
      <text x="190" y="101" textAnchor="end">
        this week
      </text>
    </svg>
  );
}

const s = (e: SessionEntry) => (e.kind === 'hold' ? ' s' : '');
const titleOf = (x: Session) => skillById(x.skillId)?.name ?? x.routineName ?? x.entries[0]?.name ?? 'Practice';
const poseOf = (x: Session): PoseId => (x.skillId ? (RUNGS.get(x.entries[0]?.exerciseId)?.pose ?? skillById(x.skillId)?.rungs.at(-1)?.pose) : undefined) ?? 'sit';

function climbText(x: Session): string {
  if (x.climbedTo === TOP) return 'Every step climbed';
  const to = RUNGS.get(x.climbedTo!);
  return to ? `Climbed to ${nb(low(to.name))}` : 'Climbed a step';
}

/** What's behind a row: the goal, both sides, and when it was. */
function Details({ session: x }: { session: Session }) {
  const took = Math.max(1, Math.round(x.durationSec / 60));
  const when = `Took ${plural(took, 'minute')}, at ${time(x.startedAt)}.`;
  const one = x.skillId ? x.entries[0] : undefined;
  if (!one) {
    return (
      <>
        <ul>
          {x.entries.map((e, i) => (
            <li key={i}>
              {nb(e.name)}: {perSet(e.sets).join(', ')}
              {s(e)}
            </li>
          ))}
        </ul>
        <p>{when}</p>
      </>
    );
  }
  const side = (which: 'L' | 'R') => one.sets.filter((n) => n.side === which).map((n) => n.actual).join(', ');
  return (
    <p>
      Goal {amount(one.kind, one.sets[0]?.target ?? 0)}. {one.sets.some((n) => n.side) && `Left ${side('L') || 0}${s(one)}, right ${side('R') || 0}${s(one)}. `}
      {when}
    </p>
  );
}

/** Rows shown before "Show all". */
const FEW = 10;

export function Log({ notice }: { notice: ReactNode }) {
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
      <div className="app">
        <Top title="Log" />
        <main className="scroll">
          {notice}
          <Scene pose="sit" leaves={false} />
          <div className="say">
            <h2 className="h1">Nothing here yet</h2>
            <p>Finish a practice and it shows up here.</p>
          </div>
        </main>
        <Foot main="Choose a skill" onMain={() => go('all')} />
        <TabBar current="log" />
      </div>
    );
  }

  const now = Date.now();
  const top = bests(sessions);
  return (
    <div className="app">
      <Top title="Log" />
      <main className="scroll">
        <div className="col pad">
          {notice}
          <div className="facts">
            <p>
              <b>{climbed}</b>
              {climbed === 1 ? 'step climbed' : 'steps climbed'}
            </p>
            <div>
              <p className="soft">practices a week</p>
              <WeekBars weeks={perWeek(sessions, now)} />
            </div>
          </div>
          <h2 className="sr-only">Practices</h2>
          <ul>
            {sessions.slice(0, all ? undefined : FEW).map((x, i) => {
              const isOpen = open === x.id;
              const month = monthName(x.startedAt, now);
              const one = x.skillId ? x.entries[0] : undefined;
              return (
                <li key={x.id}>
                  {month !== monthName(i > 0 ? sessions[i - 1].startedAt : now, now) && <h3 className="soft month">{month}</h3>}
                  <button className="item" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : x.id)}>
                    <Thumb pose={poseOf(x)} />
                    <span>
                      <b>{nb(titleOf(x))}</b>
                      <small>
                        {one ? nb(one.name) : plural(x.entries.length, 'exercise')}, <span className="nw">{dayOf(x.startedAt)}</span>
                      </small>
                      {x.climbedTo && <small className="up">{climbText(x)}</small>}
                    </span>
                    <span className="v">{one ? `${perSet(one.sets).join(', ')}${s(one)}` : clock(x.durationSec)}</span>
                  </button>
                  {isOpen && (
                    <div className="opened">
                      <Details session={x} />
                      <button className="wide" onClick={() => setDeleting(x)}>
                        Delete
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {sessions.length > FEW && (
            <button className="wide" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? 'Show fewer' : `Show all ${sessions.length}`}
            </button>
          )}
          {top.length > 0 && (
            <>
              <h2>Bests</h2>
              <ul>
                {top.map((b) => (
                  <li key={b.id} className="item">
                    <Thumb pose={RUNGS.get(b.id)!.pose} />
                    <span>
                      <b>{nb(b.name)}</b>
                      <small>{day(b.on)}</small>
                    </span>
                    <span className="v">{amount(b.kind, b.value)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </main>
      <TabBar current="log" />
      {deleting && (
        <Sheet
          title="Delete it?"
          text={`${titleOf(deleting)}, ${dayOf(deleting.startedAt)}, ${time(deleting.startedAt)}. It leaves your weeks and bests too, for good. The steps you climbed stay.`}
          onClose={() => setDeleting(null)}
          small={[{ label: 'Delete', onClick: () => void db.sessions.delete(deleting.id).then(() => setDeleting(null)) }]}
          main={{ label: 'Keep it', onClick: () => setDeleting(null) }}
        />
      )}
    </div>
  );
}
