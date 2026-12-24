import { useEffect } from 'react';
import { db, getPrefs } from './db/db';
import { useLive } from './db/useLive';
import { setMuted } from './player/audio';
import { setVibration } from './player/haptics';
import { go, useRoute } from './router';
import { ExerciseDetail } from './screens/ExerciseDetail';
import { Library } from './screens/Library';
import { Log } from './screens/Log';
import { Player } from './screens/Player';
import { Routines } from './screens/Routines';
import { Settings } from './screens/Settings';
import type { Theme } from './types';
import { TabBar } from './ui/TabBar';
import { UpdateToast } from './ui/UpdateToast';

const THEME_COLOR = { dark: '#0b0d10', light: '#ffffff' };

function applyTheme(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const mode = dark ? 'dark' : 'light';
  document.documentElement.dataset.theme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[mode]);
}

export function App() {
  const route = useRoute();
  const prefs = useLive(() => getPrefs(), []);
  const active = useLive(() => db.active.get('current'), []);

  useEffect(() => {
    if (!prefs) return;
    setMuted(!prefs.sound);
    setVibration(prefs.vibration);
    applyTheme(prefs.theme);
    if (prefs.theme !== 'system') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [prefs]);

  const [page = 'routines', id] = route;

  if (page === 'play' && id) {
    return (
      <>
        <Player routineId={id} />
        <UpdateToast />
      </>
    );
  }

  let screen;
  let tab = page;
  switch (page) {
    case 'library':
      screen = <Library />;
      break;
    case 'exercise':
      screen = <ExerciseDetail id={id ?? ''} />;
      tab = 'library';
      break;
    case 'log':
      screen = <Log />;
      break;
    case 'settings':
      screen = <Settings />;
      break;
    default:
      screen = <Routines />;
      tab = 'routines';
  }

  return (
    <div className="app">
      {active && (
        <button className="resume-banner" onClick={() => go('play', active.routineId)}>
          <span>
            {active.state.status === 'finished' ? 'Unsaved workout' : 'Workout in progress'}: <b>{active.routineName}</b>
          </span>
          <span className="resume-cta">{active.state.status === 'finished' ? 'Review' : 'Resume'}</span>
        </button>
      )}
      <main className="screen">{screen}</main>
      <TabBar current={tab} />
      <UpdateToast />
    </div>
  );
}
