import { useEffect, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Icon } from './icons';

const HOUR = 60 * 60 * 1000;

/**
 * Reloads once the new version has taken over. The library only does this for pages the service worker
 * already controls, so on a first visit its Reload button would do nothing.
 */
async function reloadWhenReady(activate: () => Promise<void>) {
  const next = (await navigator.serviceWorker.getRegistration())?.waiting;
  if (!next) return location.reload();
  next.addEventListener('statechange', () => {
    if (next.state === 'activated') location.reload();
  });
  await activate();
}

/**
 * Registers the service worker and returns "A new version is ready" when a deploy lands.
 * Reload swaps to the new version; IndexedDB (places, log, a practice in progress) is untouched.
 * Only the tab screens show it, so it never sits on top of a practice.
 * iOS Home Screen apps rarely check for updates by themselves, so it also checks whenever the app comes back.
 */
export function useUpdateNotice(): ReactNode {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const check = () => {
        if (document.visibilityState === 'visible' && navigator.onLine) void reg.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', check);
      setInterval(check, HOUR);
    },
  });

  useEffect(() => {
    if (!offlineReady) return;
    const t = setTimeout(() => setOfflineReady(false), 4000);
    return () => clearTimeout(t);
  }, [offlineReady, setOfflineReady]);

  if (needRefresh) {
    return (
      <div className="board" role="status">
        <p>A new version is ready.</p>
        <button className="go" onClick={() => void reloadWhenReady(() => updateServiceWorker(true))}>
          Reload
        </button>
        <button className="ib" aria-label="Later" onClick={() => setNeedRefresh(false)}>
          {Icon.close}
        </button>
      </div>
    );
  }
  if (offlineReady) {
    return (
      <div className="board" role="status">
        <p>Ready to work offline.</p>
      </div>
    );
  }
  return null;
}
