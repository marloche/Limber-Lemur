import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Icon } from './icons';
import { Climber, Sitter } from './Lemur';

// The parts every screen is built from: wall bars, a title board, crash mats, a ladder, pegs.

type Vars = CSSProperties & Record<`--${string}`, string | number>;

interface PageProps {
  title: string;
  /** Button at the right end of the board. */
  action?: ReactNode;
  /** What is fixed at the bottom, so the page leaves room for it. */
  foot: 'tabs' | 'mat' | 'thin' | 'none';
  children: ReactNode;
}

export function Page({ title, action, foot, children }: PageProps) {
  return (
    <main className="wall" data-foot={foot}>
      <header className="board">
        <h1 className="disp">{title}</h1>
        {action}
      </header>
      <div className="body">{children}</div>
    </main>
  );
}

export const Rung = () => <div className="rung" />;

export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <Sitter />
      <Rung />
      <h2 className="disp">{title}</h2>
      <p className="soft">{text}</p>
      {children}
    </div>
  );
}

/** Crash mat across the bottom: small buttons on the top face, the main one on the front. Red waits for a tap, blue doesn't. */
export function Mat({ hot = false, top, children }: { hot?: boolean; top?: ReactNode; children: ReactNode }) {
  const n = Children.toArray(top).length;
  const seams = Array.from({ length: Math.max(0, n - 1) }, (_, i) => (375 * (i + 1)) / n);
  return (
    <div className="mat" data-hot={hot || undefined} data-thin={n ? undefined : ''}>
      <div className="mat-top">
        <svg viewBox="0 0 375 62" preserveAspectRatio="none" aria-hidden="true">
          <path d="M16 0H359L375 62H0Z" style={{ fill: 'var(--mat-top)' }} />
          {seams.map((x) => (
            <path key={x} d={`M${x + (187.5 - x) * 0.085} 0L${x} 62`} style={{ stroke: 'var(--mat-low)' }} strokeWidth="3" />
          ))}
        </svg>
        {top}
      </div>
      <div className="mat-front">{children}</div>
    </div>
  );
}

/** Places something at rung `k` of the ladder it is in. */
export const rungVars = (k: number): Vars => ({ '--k': k });

interface LadderProps {
  /** Number of rungs, easiest at the bottom. */
  rungs: number;
  /** The rung I'm on: the ones below it are lit and white tape marks it. -1 = not started, `rungs` = all climbed. */
  place: number;
  /** Where the lemur is: hanging from my rung, or sitting on the ground. */
  lemur: 'climbing' | 'ground';
  /** Placed on the same scale as the rungs: use `rungVars(k)`. */
  children?: ReactNode;
}

export function Ladder({ rungs, place, lemur, children }: LadderProps) {
  const all = place >= rungs;
  return (
    <div className="ladder" style={{ '--n': rungs - 1 } as Vars}>
      <div className="ladder-bars" aria-hidden="true">
        <i className="post" />
        {place >= 0 && <i className={all ? 'post lit all' : 'post lit'} style={rungVars(place)} />}
        {Array.from({ length: rungs }, (_, k) => (
          <i key={k} className={k < place ? 'step lit' : 'step'} style={rungVars(k)} />
        ))}
        {place >= 0 && !all && <i className="mark" style={rungVars(place)} />}
        {lemur === 'ground' ? (
          <div className="grounded">
            <Sitter size={110} ground />
          </div>
        ) : (
          <div className="climber" style={rungVars(Math.min(place, rungs - 1))}>
            <Climber />
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

interface PegsProps {
  /** Read out with the buttons, e.g. "Rest". */
  label: string;
  value: number;
  unit?: string;
  /** Leaves the number out, for when it's shown elsewhere. */
  bare?: boolean;
  onStep: (dir: 1 | -1) => void;
}

/** A number with a wooden peg on each side. */
export function Pegs({ label, value, unit, bare, onStep }: PegsProps) {
  return (
    <span className="pegs">
      <button type="button" className="peg" aria-label={`${label}: less`} onClick={() => onStep(-1)}>
        −
      </button>
      {!bare && (
        <output>
          {value}
          {unit ? ` ${unit}` : ''}
        </output>
      )}
      <button type="button" className="peg" aria-label={`${label}: more`} onClick={() => onStep(1)}>
        +
      </button>
    </span>
  );
}

export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return <button type="button" className="sw" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}

/** A tick box on the top face of a mat. */
export function Tick({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} onClick={() => onChange(!on)}>
      <span className="tick">{on && Icon.tick}</span>
      {label}
    </button>
  );
}

export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button type="button" key={id} aria-pressed={id === value} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export interface SheetAction {
  label: string;
  tone: 'hot' | 'dull' | 'cool';
  onClick: () => void;
}

interface SheetProps {
  title: string;
  text: string;
  /** Drawing to the right of the text. */
  art?: ReactNode;
  children?: ReactNode;
  actions: SheetAction[];
  onClose: () => void;
}

/** A question from the bottom of the screen. Put the safe answer last: it gets the focus. */
export function Sheet({ title, text, art, children, actions, onClose }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const safe = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    safe.current?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      aria-describedby="sheet-text"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <Rung />
      <div className="sheet-say">
        <div className={art ? 'sheet-art' : undefined}>
          <div>
            <h2 id="sheet-title" className="disp">
              {title}
            </h2>
            <p id="sheet-text" className={art || children ? undefined : 'soft'}>
              {text}
            </p>
          </div>
          {art}
        </div>
        {children}
      </div>
      {actions.map((a, i) => (
        <button key={a.label} ref={i === actions.length - 1 ? safe : undefined} className="slab" data-tone={a.tone} onClick={a.onClick}>
          {a.label}
        </button>
      ))}
    </dialog>
  );
}
