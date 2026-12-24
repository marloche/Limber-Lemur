import { useEffect, useState } from 'react';

export type WakeLockStatus = 'on' | 'off' | 'unsupported' | 'failed';

/**
 * Keeps the screen on while `want` is true. The browser drops the lock whenever the page is hidden,
 * so it is asked for again each time the page comes back. Home Screen apps before iOS 18.4 refuse it: that
 * shows as 'failed' and nothing else breaks.
 */
export function useWakeLock(want: boolean): WakeLockStatus {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [status, setStatus] = useState<WakeLockStatus>(supported ? 'off' : 'unsupported');

  useEffect(() => {
    if (!supported || !want) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return;
      try {
        sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          void sentinel.release();
          return;
        }
        setStatus('on');
        sentinel.addEventListener('release', () => {
          if (!cancelled) setStatus('off');
        });
      } catch {
        if (!cancelled) setStatus('failed');
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', acquire);
      if (sentinel && !sentinel.released) void sentinel.release();
      setStatus('off');
    };
  }, [want, supported]);

  return status;
}
