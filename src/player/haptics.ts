// Vibration where the browser has it (Android Chrome). iOS Safari has no Vibration API, so this does nothing there.

let enabled = true;

export function setVibration(value: boolean): void {
  enabled = value;
}

export const canVibrate = (): boolean => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

export function buzz(pattern: number | number[]): void {
  if (!enabled || !canVibrate()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* blocked without a recent tap on some browsers */
  }
}
