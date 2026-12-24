import { useEffect } from 'react';
import { db, getPrefs } from './db/db';
import { useLive } from './db/useLive';
import { setMuted } from './player/audio';
import { setVibration } from './player/haptics';
import { go, useRoute } from './router';
import { ExerciseDetail } from './screens/ExerciseDetail';
import { ExerciseForm } from './screens/ExerciseForm';
import { Library } from './screens/Library';
import { Log } from './screens/Log';
import { Player } from './screens/Player';
import { RoutineEditor } from './screens/RoutineEditor';
import { Routines } from './screens/Routines';
import { Settings } from './screens/Settings';
import type { Theme } from './types';
import { TabBar } from './ui/TabBar';
import { UpdateToast } from './ui/UpdateToast';

const THEME_COLOR = { dark: '#0e0b09', light: '#e4eaee' };

function applyTheme(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const mode = dark ? 'dark' : 'light';
  document.documentElement.dataset.theme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[mode]);
}

/** A workout waiting to be finished or saved. */
function ResumeStrip() {
  const active = useLive(() => db.active.get('current'), []);
  if (!active) return null;
  const { state } = active;
  const total = state.steps.filter((s) => s.type === 'work').length;
  const done = state.results.filter((r) => r !== null).length;
  const finished = state.status === 'finished';
  return (
    <button className="strip" onClick={() => go('play', active.routineId)}>
      <span>
        {finished ? 'Not saved yet' : `${state.status === 'paused' ? 'Paused at set' : 'At set'} ${Math.min(total, done + 1)} of ${total}`}
        <b>{active.routineName}</b>
      </span>
      <em>{finished ? 'Review' : 'Resume'}</em>
    </button>
  );
}

export function App() {
  const [page = 'routines', id = ''] = useRoute();
  const prefs = useLive(() => getPrefs(), []);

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

  useEffect(() => {
    window.scrollTo(0, 0); // in braces: newer Chrome returns a promise here, which React would take for a cleanup
  }, [page, id]);

  let screen;
  let tab: string | null = page;
  switch (page) {
    case 'play':
      screen = <Player key={id} routineId={id} />;
      tab = null;
      break;
    case 'edit':
      screen = <RoutineEditor key={id} id={id} />;
      tab = null;
      break;
    case 'edit-exercise':
      screen = <ExerciseForm key={id} id={id} onBack={() => (id === 'new' ? go('library') : go('exercise', id))} onDone={(ex) => (ex ? go('exercise', ex.id) : go('library'))} />;
      tab = null;
      break;
    case 'library':
      screen = <Library />;
      break;
    case 'exercise':
      screen = <ExerciseDetail id={id} />;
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
    <>
      {screen}
      {tab === 'routines' && <ResumeStrip />}
      {tab && <TabBar current={tab} />}
      <UpdateToast hidden={!tab} />
    </>
  );
}
