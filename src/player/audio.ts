// Short beeps made with Web Audio: no sound files to download or cache.
// iOS only lets audio start after a tap, so unlockAudio() runs on the first tap of a session.

let ctx: AudioContext | null = null;
let muted = false;
let scheduled: OscillatorNode[] = [];

export function setMuted(value: boolean): void {
  muted = value;
  if (muted) cancelScheduled();
}

export function unlockAudio(): void {
  try {
    // Lets beeps play with the ring/silent switch on, where Safari supports it.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
  } catch {
    /* older Safari: the silent switch still mutes */
  }
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  // A silent blip inside the tap is what actually unlocks output on iOS.
  tone(440, 0.001, 0, 0.0001);
}

function tone(freq: number, durSec: number, atSec: number, gain = 0.25): OscillatorNode | null {
  if (!ctx || ctx.state !== 'running') return null;
  const t = ctx.currentTime + Math.max(0, atSec);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + durSec);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + durSec + 0.02);
  return osc;
}

export function cancelScheduled(): void {
  for (const o of scheduled) {
    try {
      o.stop();
    } catch {
      /* already stopped */
    }
  }
  scheduled = [];
}

/** Beeps at 3, 2 and 1 s before `endsAt` (wall clock ms), scheduled on the audio clock so they land on time. */
export function scheduleCountdown(endsAt: number): void {
  cancelScheduled();
  if (muted || !ctx) return;
  const now = Date.now();
  for (const k of [3, 2, 1]) {
    const at = endsAt - k * 1000;
    if (at < now - 50) continue;
    const osc = tone(660, 0.12, (at - now) / 1000);
    if (osc) scheduled.push(osc);
  }
}

/** Two rising notes the moment a hold reaches its goal, for when I can't see the screen. */
export function scheduleGoal(at: number): void {
  cancelScheduled();
  if (muted || !ctx) return;
  const wait = (at - Date.now()) / 1000;
  if (wait < 0) return;
  for (const osc of [tone(880, 0.16, wait), tone(1320, 0.3, wait + 0.16)]) if (osc) scheduled.push(osc);
}

/** A step just started: higher for work, lower for rest. */
export function transitionBeep(kind: 'work' | 'rest'): void {
  if (muted) return;
  if (kind === 'work') {
    tone(990, 0.25, 0);
  } else {
    tone(520, 0.25, 0);
  }
}

export function finishChime(): void {
  if (muted) return;
  tone(660, 0.18, 0);
  tone(880, 0.18, 0.18);
  tone(1320, 0.35, 0.36);
}
