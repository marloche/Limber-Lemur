import { useState } from 'react';
import { Icon } from './icons';

const KEY = 'limber-lemur:install-hint-dismissed';

export const isIOS = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function shouldShow(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  const installed = nav.standalone === true || matchMedia('(display-mode: standalone)').matches;
  // Other iOS browsers and in-app views have their own menus, so the steps below wouldn't match.
  const safari = /Safari\//.test(nav.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|DuckDuckGo/.test(nav.userAgent);
  return isIOS() && safari && !installed && localStorage.getItem(KEY) === null;
}

/** Only in Safari on iPhone or iPad, until the app is installed or this is dismissed. */
export function InstallHint() {
  const [show, setShow] = useState(shouldShow);
  if (!show) return null;
  return (
    <div className="board">
      <p>Keep it on your phone: tap {Icon.share} Share, then Add to Home Screen.</p>
      <button
        className="ib"
        aria-label="Close"
        onClick={() => {
          localStorage.setItem(KEY, '1');
          setShow(false);
        }}
      >
        {Icon.close}
      </button>
    </div>
  );
}
