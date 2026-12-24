import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { CATEGORIES, type Category } from '../types';
import { Icon } from './icons';
import { Athlete, Climber, Sitter } from './Lemur';

// The parts every screen is built from: wall bars, a title board, crash mats, pegs.

type Vars = CSSProperties & Record<`--${string}`, string | number>;

interface PageProps {
  title: string;
  onBack?: () => void;
  /** Icon button at the right end of the board. */
  action?: ReactNode;
  /** What is fixed at the bottom, so the page leaves room for it. */
  foot: 'tabs' | 'mat' | 'thin' | 'none';
  children: ReactNode;
}

export function Page({ title, onBack, action, foot, children }: PageProps) {
  return (
    <main className="wall" data-foot={foot}>
      <header className="board" data-back={onBack ? '' : undefined}>
        {onBack && (
          <button className="ib" aria-label="Back" onClick={onBack}>
            {Icon.back}
          </button>
        )}
        <h1 className="disp">{title}</h1>
        {action}
      </header>
      <div className="body">{children}</div>
    </main>
  );
}

export const Rung = () => <div className="rung" />;

export function Empty({ title, text, size, children }: { title: string; text: string; size?: number; children?: ReactNode }) {
  return (
    <div className="empty">
      <Sitter size={size} />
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

interface LadderProps {
  /** Number of rungs: one per set (two when a set runs left then right). */
  rungs: number;
  /** The current rung; everything up to it is lit. -1 = not started. */
  current: number;
  /** Rungs where a new exercise starts; marked with tape. */
  starts: number[];
  climber?: boolean;
  /** Placed on the same scale as the rungs: use `rungVars(k)`. */
  children?: ReactNode;
  minHeight?: number;
}

export const rungVars = (k: number): Vars => ({ '--k': k });

export function Ladder({ rungs, current, starts, climber, children, minHeight }: LadderProps) {
  return (
    <div className="ladder" style={{ '--n': Math.max(1, rungs - 1), minHeight } as Vars}>
      <div className="ladder-bars" aria-hidden="true">
        <i className="upright" />
        <i className="upright lit" style={rungVars(current)} />
        {Array.from({ length: rungs }, (_, k) => (
          <i key={k} className={k <= current ? 'step lit' : 'step'} style={rungVars(k)} />
        ))}
        {starts
          .filter((k) => k > 0)
          .map((k) => (
            <i key={`t${k}`} className="mark" style={rungVars(k - 0.5)} />
          ))}
        {climber && (
          <div className="climber" style={rungVars(Math.max(0, current))}>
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
  onStep: (dir: 1 | -1) => void;
  /** Lets the number be typed as well. */
  onType?: (value: number) => void;
}

/** A number with a wooden peg on each side. */
export function Pegs({ label, value, unit, onStep, onType }: PegsProps) {
  return (
    <span className="pegs">
      <button type="button" className="peg" aria-label={`${label}: less`} onClick={() => onStep(-1)}>
        −
      </button>
      {onType ? (
        <input
          type="number"
          inputMode="numeric"
          min={0}
          aria-label={label}
          value={value}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onType(e.target.valueAsNumber)}
        />
      ) : (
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

export function Switch({ label, on, onChange, disabled }: { label: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" className="sw" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} />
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

/** The six lemurs on a rung. With nothing picked they are all lit. */
export function CategoryPicker({ value, onPick }: { value: Category | null; onPick: (c: Category) => void }) {
  return (
    <div className="line-up" role="group" aria-label="Category">
      <i className="rung" />
      {CATEGORIES.map((c) => (
        <button type="button" key={c.id} aria-pressed={value === c.id} data-off={(value !== null && value !== c.id) || undefined} onClick={() => onPick(c.id)}>
          <Athlete category={c.id} size={50} />
          <span>{c.label}</span>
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

/** A question from the bottom of the screen. Put the safe answer last: it gets the focus. */
export function Sheet({ title, text, actions, onClose }: { title: string; text: string; actions: SheetAction[]; onClose: () => void }) {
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
        <h2 id="sheet-title" className="disp">
          {title}
        </h2>
        <p id="sheet-text" className="soft">
          {text}
        </p>
      </div>
      {actions.map((a, i) => (
        <button key={a.label} ref={i === actions.length - 1 ? safe : undefined} className="slab" data-tone={a.tone} onClick={a.onClick}>
          {a.label}
        </button>
      ))}
    </dialog>
  );
}
