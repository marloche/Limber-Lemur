import { useEffect, useId, useRef, type ReactNode } from 'react';
import { nb } from '../logic/format';
import { drawLemur, type DrawOptions } from './draw';
import { Icon } from './icons';
import type { PoseId } from './poses';
import { Branch, Leaves } from './wood';

// The parts every screen is built from: a lemur, the moon, and the buttons at the bottom.

export function Lemur({ pose, ...options }: { pose: PoseId } & DrawOptions) {
  const { viewBox, inner } = drawLemur(pose, options);
  return <svg className="lem" viewBox={viewBox} fill="none" aria-hidden="true" dangerouslySetInnerHTML={{ __html: inner }} />;
}

/** A small moon with the whole lemur in it. */
export const Thumb = ({ pose }: { pose: PoseId }) => (
  <span className="thumb moonlit">
    <Lemur pose={pose} gearWidth={6} center="xy" />
  </span>
);

/** Across and down in percent, then the size. The big ones are drawn with four points. */
const STARS: [x: number, y: number, r: number][] = [
  [4, 48, 1.6], [96, 45, 2], [3, 76, 1.2], [97, 81, 1.5], [7, 62, 5], [94, 63, 1.1], [14, 88, 1.3], [87, 90, 1.7], [20, 30, 1.5], [80, 26, 4.5],
  [27, 58, 1], [74, 66, 1], [9, 37, 1], [91, 34, 1.2], [36, 9, 1.3], [62, 6, 1.6], [50, 13, 1], [11, 70, 1], [90, 73, 4],
];
const FLIES: [x: number, y: number][] = [[8, 82], [92, 56], [15, 66], [85, 80]];

/** The lemur on its branch in front of the moon. It fills whatever height is left. */
export function Scene({ pose, leaves = true, onClick }: { pose: PoseId; leaves?: boolean; onClick?: () => void }) {
  return (
    <div className="scene moonlit" aria-hidden="true" onClick={onClick}>
      <svg className="stars">
        {STARS.map(([x, y, r], i) => (
          <svg key={i} x={`${x}%`} y={`${y}%`} overflow="visible" className={i % 3 ? undefined : 'twinkle'}>
            {r < 3 ? <circle r={r} /> : <path d="M0 -1Q.12 -.12 1 0Q.12 .12 0 1Q-.12 .12 -1 0Q-.12 -.12 0 -1Z" transform={`scale(${r * 1.3})`} />}
          </svg>
        ))}
      </svg>
      <i className="moon" />
      {leaves && (
        <>
          <Leaves />
          <Leaves />
        </>
      )}
      {FLIES.map(([x, y]) => (
        <i key={x} className="fly" style={{ left: `${x}%`, top: `${y}%` }} />
      ))}
      <Branch leafy />
      <div className="figure">
        <Lemur pose={pose} gearWidth={4} />
      </div>
    </div>
  );
}

export function Top({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <header className="top">
      {onBack && (
        <button className="ib" aria-label="Back" onClick={onBack}>
          {Icon.back}
        </button>
      )}
      <h1 data-long={title.length > 17 || undefined}>{title}</h1>
    </header>
  );
}

interface FootProps {
  /** Up to three smaller buttons. */
  small?: ReactNode[];
  /** The next thing to do. It never deletes or replaces anything. */
  main: string;
  onMain: () => void;
  disabled?: boolean;
  /** Goes above the buttons. */
  children?: ReactNode;
}

/** The buttons at the bottom of a screen: one big one, and smaller ones above it. */
export function Foot({ small = [], main, onMain, disabled, children }: FootProps) {
  return (
    <footer className="foot">
      {children}
      {small.length > 0 && <div className="small">{small}</div>}
      <button className="main" disabled={disabled} onClick={onMain}>
        {main}
      </button>
    </footer>
  );
}

export function Check({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" className="check" role="checkbox" aria-checked={on} onClick={() => onChange(!on)}>
      <span className="tick">{on && Icon.tick}</span>
      {nb(label)}
    </button>
  );
}

/** Steps once per tap, and keeps going while it is held down. */
export function StepButton({ label, onStep, children }: { label: string; onStep: () => void; children: ReactNode }) {
  const step = useRef(onStep);
  useEffect(() => {
    step.current = onStep;
  });
  const timer = useRef(0);
  const held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const again = () => {
    held.current = true;
    step.current();
    timer.current = window.setTimeout(again, 90);
  };
  return (
    <button
      type="button"
      className="step"
      aria-label={label}
      onPointerDown={() => {
        held.current = false;
        stop();
        timer.current = window.setTimeout(again, 450);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (!held.current) step.current();
        held.current = false;
      }}
    >
      {children}
    </button>
  );
}

interface StepperProps {
  /** Read out with the buttons, e.g. "Rest". */
  label: string;
  value: number;
  unit?: string;
  onStep: (dir: 1 | -1) => void;
}

export function Stepper({ label, value, unit, onStep }: StepperProps) {
  return (
    <span className="stepper">
      <StepButton label={`${label}: less`} onStep={() => onStep(-1)}>
        −
      </StepButton>
      <output>
        {value}
        {unit ? ` ${unit}` : ''}
      </output>
      <StepButton label={`${label}: more`} onStep={() => onStep(1)}>
        +
      </StepButton>
    </span>
  );
}

interface SheetAction {
  label: string;
  onClick: () => void;
}

interface SheetProps {
  title: string;
  text: string;
  /** Deletes something, so it sits in the corner, far from the main button. */
  away?: SheetAction;
  small?: SheetAction[];
  /** The safe answer. It gets the focus. */
  main: SheetAction;
  onClose: () => void;
}

/** A question from the bottom of the screen. */
export function Sheet({ title, text, away, small, main, onClose }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    d.querySelector<HTMLButtonElement>('.main')?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={`${id}t`}
      aria-describedby={`${id}p`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-in">
        <div className="sheet-head">
          <h2 id={`${id}t`}>{title}</h2>
          {away && (
            <button className="link" onClick={away.onClick}>
              {away.label}
            </button>
          )}
        </div>
        <p id={`${id}p`}>{text}</p>
        <Foot
          main={main.label}
          onMain={main.onClick}
          small={small?.map((a) => (
            <button key={a.label} onClick={a.onClick}>
              {a.label}
            </button>
          ))}
        />
      </div>
    </dialog>
  );
}
