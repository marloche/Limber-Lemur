import { useState } from 'react';
import { getPrefs, setPrefs } from '../db/db';
import { useLive } from '../db/useLive';
import { canVibrate } from '../player/haptics';

export function Settings() {
  const prefs = useLive(() => getPrefs(), []);
  const [updateMsg, setUpdateMsg] = useState('');

  async function checkUpdate() {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg) return setUpdateMsg('Updates work once the app is installed from the web.');
    setUpdateMsg('Checking…');
    try {
      await reg.update();
      setUpdateMsg(reg.waiting || reg.installing ? 'A new version is downloading. A Reload button will appear.' : 'You have the latest version.');
    } catch {
      setUpdateMsg("Couldn't check. Are you offline?");
    }
  }

  if (!prefs) return null;

  return (
    <>
      <h1>Settings</h1>
      <ul className="list">
        <li>
          <label className="row toggle-row">
            <span className="row-text">
              <span className="row-title">Sound</span>
              <span className="meta">Beeps at 3-2-1 and when a step changes.</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={prefs.sound}
              onChange={(e) => void setPrefs({ sound: e.target.checked })}
            />
          </label>
        </li>
        <li>
          <label className="row toggle-row">
            <span className="row-text">
              <span className="row-title">Vibration</span>
              <span className="meta">
                {canVibrate() ? 'Buzz when a step changes.' : "This browser can't vibrate (iPhone Safari has no vibration)."}
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={prefs.vibration}
              onChange={(e) => void setPrefs({ vibration: e.target.checked })}
            />
          </label>
        </li>
      </ul>

      <section>
        <h2>App</h2>
        <p className="meta">Version {__BUILD__} UTC</p>
        <button className="btn" onClick={() => void checkUpdate()}>
          Check for update
        </button>
        {updateMsg && (
          <p className="meta" role="status">
            {updateMsg}
          </p>
        )}
      </section>
    </>
  );
}
