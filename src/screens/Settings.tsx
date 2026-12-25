import { useRef, useState } from 'react';
import { exportBackup, importBackup, parseBackup, type Backup } from '../db/backup';
import { db, getPrefs, setPrefs } from '../db/db';
import { useLive } from '../db/useLive';
import { nextRest, plural, shortDate } from '../logic/format';
import { canVibrate } from '../player/haptics';
import { Choice, Page, Pegs, Rung, Sheet, Switch } from '../ui/gym';
import { isIOS } from '../ui/InstallHint';

/** Phones get the share sheet (Save to Files), computers a download. False when I backed out of the share sheet. */
async function saveFile(name: string, text: string): Promise<boolean> {
  const file = new File([text], name, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return false;
      // some browsers say they can share a file and then refuse: download it instead
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return true;
}

export function Settings() {
  const data = useLive(async () => {
    const [prefs, last, logged, skills] = await Promise.all([getPrefs(), db.settings.get('lastBackup'), db.sessions.count(), db.skills.toArray()]);
    return { prefs, last: typeof last?.value === 'number' ? last.value : null, logged, ladders: skills.filter((r) => r.at).length };
  }, []);
  const [updateMsg, setUpdateMsg] = useState('');
  const [backupMsg, setBackupMsg] = useState<{ title: string; text: string; bad?: boolean } | null>(null);
  const [incoming, setIncoming] = useState<Backup | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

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

  async function backUp() {
    setBackupMsg(null);
    const d = new Date();
    const day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    if (await saveFile(`limber-lemur-${day}.json`, JSON.stringify(await exportBackup()))) await db.settings.put({ key: 'lastBackup', value: Date.now() });
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    setBackupMsg(null);
    const b = parseBackup(await file.text());
    if (b) setIncoming(b);
    else setBackupMsg({ title: "That file isn't a Limber-Lemur backup.", text: 'Nothing was changed.', bad: true });
  }

  async function restore(b: Backup) {
    setIncoming(null);
    try {
      await importBackup(b);
      setBackupMsg({ title: 'Restored.', text: `${plural(b.sessions.length, 'practice')} ${b.sessions.length === 1 ? 'is' : 'are'} back${b.skills ? ', and your ladders' : ''}.` });
    } catch (e) {
      console.error(e);
      setBackupMsg({ title: "Couldn't restore that file.", text: 'Nothing was changed.', bad: true });
    }
  }

  if (!data) return null;
  const { prefs } = data;

  return (
    <Page title="Settings" foot="tabs">
      <ul className="settings">
        <li className="li">
          <span>
            <b>Rest</b>
            <small>Between sets</small>
          </span>
          <Pegs label="Rest seconds" value={prefs.restSec} unit="s" onStep={(d) => void setPrefs({ restSec: nextRest(prefs.restSec, d) })} />
        </li>
        <li className="li">
          <span>
            <b>Warm-up first</b>
            <small>Matched to the skill, 1 min</small>
          </span>
          <Switch label="Warm-up first" on={prefs.warmUp} onChange={(warmUp) => void setPrefs({ warmUp })} />
        </li>
        <li className="li">
          <span>
            <b>Stretch after</b>
            <small>What that skill tightens, 1 min</small>
          </span>
          <Switch label="Stretch after" on={prefs.stretch} onChange={(stretch) => void setPrefs({ stretch })} />
        </li>
        <li className="li">
          <span>
            <b>Sound</b>
            <small>3-2-1, goal reached and changes</small>
          </span>
          <Switch label="Sound" on={prefs.sound} onChange={(sound) => void setPrefs({ sound })} />
        </li>
        {canVibrate() && (
          <li className="li">
            <span>
              <b>Vibration</b>
              <small>Buzz when a step changes</small>
            </span>
            <Switch label="Vibration" on={prefs.vibration} onChange={(vibration) => void setPrefs({ vibration })} />
          </li>
        )}
        <li className="set-theme">
          <b>Theme</b>
          <Choice label="Theme" value={prefs.theme} options={[['system', 'System'], ['dark', 'Dark'], ['light', 'Light']]} onChange={(theme) => void setPrefs({ theme })} />
        </li>
      </ul>
      <Rung />
      <div className="grp">
        <h2 className="disp">Backup</h2>
      </div>
      {backupMsg ? (
        <p className="tape" role={backupMsg.bad ? 'alert' : 'status'}>
          <b>{backupMsg.title}</b> {backupMsg.text}
        </p>
      ) : (
        <p className="soft">{isIOS() ? 'Your phone' : 'Your browser'} can clear this app's data. The file is your only copy.</p>
      )}
      <button className="plank" onClick={() => void backUp()}>
        Save a backup file
      </button>
      <button className="plank" onClick={() => fileInput.current?.click()}>
        Restore from a file
      </button>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          void readFile(e.target.files?.[0]);
          e.target.value = ''; // so the same file can be picked again
        }}
      />
      <p className="soft after-planks">Last backup: {data.last ? shortDate(data.last) : 'never'}</p>
      <Rung />
      <div className="grp">
        <h2 className="disp">Version</h2>
        <span className="soft">{__BUILD__}</span>
      </div>
      <button className="txt" onClick={() => void checkUpdate()}>
        Check for an update
      </button>
      {updateMsg && (
        <p className="soft" role="status">
          {updateMsg}
        </p>
      )}
      {incoming && (
        <Sheet
          title={incoming.skills ? 'Replace everything?' : 'Replace your log?'}
          text={
            incoming.skills
              ? `The file has ${plural(incoming.sessions.length, 'practice')} and ${plural(incoming.skills.filter((r) => r.at).length, 'ladder')}. This device has ${plural(data.logged, 'practice')} and ${plural(data.ladders, 'ladder')}, and they will be gone for good.`
              : `This file is from before skills. Its ${plural(incoming.sessions.length, 'workout')} would replace the ${plural(data.logged, 'practice')} logged here, for good. Your ladders stay.`
          }
          onClose={() => setIncoming(null)}
          actions={[
            { label: 'Replace it all', tone: 'hot', onClick: () => void restore(incoming) },
            { label: 'Keep what I have', tone: 'cool', onClick: () => setIncoming(null) },
          ]}
        />
      )}
    </Page>
  );
}
