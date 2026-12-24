import { useState } from 'react';
import { db } from '../db/db';
import { useLive } from '../db/useLive';
import { amount, clock, dayTime, monthName } from '../logic/format';
import { bests, perWeek, weekStreak } from '../logic/stats';
import { go } from '../router';
import type { Session } from '../types';
import { Empty, Page, Rung, Sheet } from '../ui/gym';
import { Icon } from '../ui/icons';

/** Workouts per week as stacks of mats: one mat per workout. */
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
    <svg className="weeks" viewBox={`0 0 ${W} 96`} role="img" aria-label={`Workouts per week: ${weeks.map((w, i) => `${label(i)} ${w.count}`).join(', ')}`}>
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

function setsText(e: Session['entries'][number]): string {
  return `${e.sets.map((x) => `${x.side ? `${x.side} ` : ''}${x.actual}`).join(', ')}${e.kind === 'hold' ? ' s' : ''}`;
}

export function Log() {
  const sessions = useLive(() => db.sessions.orderBy('startedAt').reverse().toArray(), []);
  const [open, setOpen] = useState<string | null>(null);
  const [allBests, setAllBests] = useState(false);
  const [deleting, setDeleting] = useState<Session | null>(null);

  if (!sessions) return null;
  if (sessions.length === 0) {
    return (
      <Page title="Log" foot="tabs">
        <Empty title="No workouts yet" text="Finish a routine and save it. Your streak and bests start here.">
          <button className="plank" onClick={() => go('/')}>
            Pick a routine
          </button>
        </Empty>
      </Page>
    );
  }

  const now = Date.now();
  const streak = weekStreak(sessions, now);
  const top = bests(sessions);
  return (
    <Page title="Log" foot="tabs">
      <div className="fact">
        <div>
          <b className="streak">{streak}</b>
          <span>week{streak === 1 ? '' : 's'} in a row</span>
        </div>
        <WeekStacks weeks={perWeek(sessions, now)} />
      </div>
      {top.length > 0 && (
        <>
          <Rung />
          <div className="grp">
            <h2 className="disp">Bests</h2>
            {top.length > 3 && (
              <button className="txt" aria-expanded={allBests} onClick={() => setAllBests(!allBests)}>
                {allBests ? 'See fewer' : 'See all'}
              </button>
            )}
          </div>
          <ul>
            {top.slice(0, allBests ? undefined : 3).map((b) => (
              <li key={b.exerciseId + b.kind} className="li">
                <b>{b.name}</b>
                <span className="v">{amount(b.kind, b.value)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <Rung />
      <h2 className="disp hist">History</h2>
      <ul>
        {sessions.map((s, i) => {
          const isOpen = open === s.id;
          const month = monthName(s.startedAt, now);
          return (
            <li key={s.id}>
              {(i === 0 || month !== monthName(sessions[i - 1].startedAt, now)) && <h3 className="soft month">{month}</h3>}
              <button className="li" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
                <span>
                  <b>{s.routineName}</b>
                  <small>{dayTime(s.startedAt)}</small>
                </span>
                <span className="v">{clock(s.durationSec)}</span>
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
                  </dl>
                  <button className="txt" onClick={() => setDeleting(s)}>
                    Delete this workout
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {deleting && (
        <Sheet
          title="Delete workout?"
          text={`${deleting.routineName}, ${dayTime(deleting.startedAt)}. It leaves your streak and bests too, for good.`}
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
