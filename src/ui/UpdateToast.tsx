import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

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
 * Registers the service worker and shows "New version ready" when a deploy lands.
 * Reload swaps to the new version; IndexedDB (ladders, log, a practice in progress) is untouched.
 * `hidden` keeps it off screens with unsaved work: a practice or a ladder.
 * iOS Home Screen apps rarely check for updates by themselves, so it also checks whenever the app comes back.
 */
export function UpdateToast({ hidden }: { hidden: boolean }) {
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

  if (hidden) return null;
  if (needRefresh) {
    return (
      <div className="tape toast" role="status">
        <span>New version ready.</span>
        <button onClick={() => void reloadWhenReady(() => updateServiceWorker(true))}>
          Reload
        </button>
        <button onClick={() => setNeedRefresh(false)}>
          Later
        </button>
      </div>
    );
  }
  if (offlineReady) {
    return (
      <div className="tape toast" role="status">
        <span>Ready to work offline.</span>
      </div>
    );
  }
  return null;
}
