import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

const HOUR = 60 * 60 * 1000;

/**
 * Registers the service worker and shows "New version ready" when a deploy lands.
 * Reload swaps to the new version; IndexedDB (routines, log, a workout in progress) is untouched.
 * iOS Home Screen apps rarely check for updates by themselves, so it also checks whenever the app comes back.
 */
export function UpdateToast() {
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
      <div className="toast" role="status">
        <span>New version ready.</span>
        <button className="btn btn-accent" onClick={() => void updateServiceWorker(true)}>
          Reload
        </button>
        <button className="btn btn-ghost" onClick={() => setNeedRefresh(false)}>
          Later
        </button>
      </div>
    );
  }
  if (offlineReady) {
    return (
      <div className="toast" role="status">
        <span>Ready to work offline.</span>
      </div>
    );
  }
  return null;
}
