import { useRef, useState, type ReactNode } from 'react';
import { exportBackup, importBackup, parseBackup, type Backup } from '../db/backup';
import { db, getPrefs, setPrefs } from '../db/db';
import { useLive } from '../db/useLive';
import { day, nextRest, plural, time } from '../logic/format';
import { canVibrate } from '../player/haptics';
import { isIOS } from '../ui/InstallHint';
import { Sheet, Stepper, Top } from '../ui/parts';
import { TabBar } from '../ui/TabBar';

const onPhone = () => matchMedia('(pointer: coarse)').matches;

/** Phones get the share sheet (Save to Files), computers a download. False when I backed out of the share sheet. */
async function saveFile(name: string, text: string): Promise<boolean> {
  const file = new File([text], name, { type: 'application/json' });
  if (onPhone() && navigator.canShare?.({ files: [file] })) {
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

interface SwitchRowProps {
  label: string;
  text: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

/** The whole row is the switch. */
const SwitchRow = ({ label, text, on, onChange }: SwitchRowProps) => (
  <li>
    <button className="item" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span>
        <b>{label}</b>
        <small>{text}</small>
      </span>
      <i className="sw" />
    </button>
  </li>
);

const built = Date.parse(__BUILD__);

export function Settings({ notice }: { notice: ReactNode }) {
  const data = useLive(async () => {
    const [prefs, last, logged, skills] = await Promise.all([getPrefs(), db.settings.get('lastBackup'), db.sessions.count(), db.skills.toArray()]);
    return { prefs, last: typeof last?.value === 'number' ? last.value : null, logged, empty: logged === 0 && !skills.some((r) => r.at) };
  }, []);
  const [updateMsg, setUpdateMsg] = useState('');
  const [backupMsg, setBackupMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [incoming, setIncoming] = useState<Backup | null>(null);
  const [savedFirst, setSavedFirst] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function checkUpdate() {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg) return setUpdateMsg('Updates work once the app is installed from the web.');
    setUpdateMsg('Checking…');
    try {
      await reg.update();
      setUpdateMsg(reg.waiting || reg.installing ? 'A new version is coming. A Reload button will show up here.' : 'You have the latest version.');
    } catch {
      setUpdateMsg("Couldn't check. Are you offline?");
    }
  }

  async function backUp(): Promise<boolean> {
    setBackupMsg(null);
    const d = new Date();
    const date = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    const saved = await saveFile(`limber-lemur-${date}.json`, JSON.stringify(await exportBackup()));
    if (saved) await db.settings.put({ key: 'lastBackup', value: Date.now() });
    return saved;
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    setBackupMsg(null);
    setSavedFirst(false);
    const b = parseBackup(await file.text());
    if (b) setIncoming(b);
    else setBackupMsg({ text: "That file isn't a Limber-Lemur backup. Nothing was changed.", bad: true });
  }

  async function restore(b: Backup) {
    setIncoming(null);
    try {
      await importBackup(b);
      setBackupMsg({ text: `Restored. ${plural(b.sessions.length, 'practice')} ${b.sessions.length === 1 ? 'is' : 'are'} back${b.skills ? ', and your steps' : ''}.` });
    } catch (e) {
      console.error(e);
      setBackupMsg({ text: "Couldn't restore that file. Nothing was changed.", bad: true });
    }
  }

  if (!data) return null;
  const { prefs } = data;

  function askRestore(b: Backup) {
    const made = Date.parse(b.exportedAt);
    const what = plural(b.sessions.length, b.skills ? 'practice' : 'workout');
    const file = Number.isNaN(made) ? `The file has ${what}.` : `The file is from ${day(made)} and has ${what}.`;
    const here = `This ${onPhone() ? 'phone' : 'computer'} has ${data!.logged}.`;
    const notNow = { label: 'Not now', onClick: () => setIncoming(null) };
    const go = { label: 'Restore', onClick: () => void restore(b) };
    if (data!.empty) return <Sheet title="Restore this file?" text={file} onClose={notNow.onClick} small={[notNow]} main={go} />;
    return (
      <Sheet
        title={b.skills ? 'Replace everything?' : 'Replace your log?'}
        text={`${file} ${here} ${b.skills ? 'Restoring replaces them all.' : 'Restoring replaces them. Your steps stay.'}${savedFirst ? ' What you have now is backed up.' : ''}`}
        onClose={notNow.onClick}
        small={[notNow, go]}
        main={{ label: savedFirst ? 'Save it again' : 'Save a backup first', onClick: () => void backUp().then((ok) => ok && setSavedFirst(true)) }}
      />
    );
  }

  return (
    <div className="app">
      <Top title="Settings" />
      <main className="scroll">
        <div className="col pad settings">
          {notice}
          <ul>
            <li className="item">
              <b>Rest</b>
              <Stepper label="Rest" value={prefs.restSec} unit="s" onStep={(d) => void setPrefs({ restSec: nextRest(prefs.restSec, d) })} />
            </li>
            <SwitchRow label="Warm-up first" text="Matched to the skill, 1 to 2 min" on={prefs.warmUp} onChange={(warmUp) => void setPrefs({ warmUp })} />
            <SwitchRow label="Stretch after" text="What that skill tightens, 1 min" on={prefs.stretch} onChange={(stretch) => void setPrefs({ stretch })} />
            <SwitchRow label="Sound" text="Beeps at 3-2-1 and at your goal" on={prefs.sound} onChange={(sound) => void setPrefs({ sound })} />
            {canVibrate() && <SwitchRow label="Vibration" text="Buzzes when a step changes" on={prefs.vibration} onChange={(vibration) => void setPrefs({ vibration })} />}
          </ul>
          <h2>Backup</h2>
          <p className="soft">
            {isIOS() ? 'Your phone' : 'Your browser'} can clear this app's data. The file is your only copy. Last saved: {data.last ? `${day(data.last)}, ${time(data.last)}` : 'never'}.
          </p>
          {backupMsg && (
            <p className="told" role={backupMsg.bad ? 'alert' : 'status'}>
              {backupMsg.text}
            </p>
          )}
          <button className="wide" onClick={() => void backUp()}>
            Save a backup file
          </button>
          <button className="wide" onClick={() => fileInput.current?.click()}>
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
          <h2>Version</h2>
          <p className="soft">
            {day(built)}, {time(built)}
          </p>
          {updateMsg && (
            <p className="told" role="status">
              {updateMsg}
            </p>
          )}
          <button className="wide" onClick={() => void checkUpdate()}>
            Check for an update
          </button>
        </div>
      </main>
      <TabBar current="settings" />
      {incoming && askRestore(incoming)}
    </div>
  );
}
