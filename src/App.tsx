import { useEffect } from 'react';
import { skillById } from './content/skills';
import { db, getPrefs } from './db/db';
import { useLive } from './db/useLive';
import { comingSet, currentStep, type SessionState } from './engine/session';
import { setMuted } from './player/audio';
import { setVibration } from './player/haptics';
import { go, useRoute } from './router';
import { Log } from './screens/Log';
import { Practice } from './screens/Practice';
import { Settings } from './screens/Settings';
import { Skill } from './screens/Skill';
import { Skills } from './screens/Skills';
import type { Theme } from './types';
import { TabBar, type Tab } from './ui/TabBar';
import { UpdateToast } from './ui/UpdateToast';

const THEME_COLOR = { dark: '#0e0b09', light: '#e4eaee' };

function applyTheme(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const mode = dark ? 'dark' : 'light';
  document.documentElement.dataset.theme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[mode]);
}

function whereAt(state: SessionState, sets: number): string {
  if (state.status === 'finished') return 'Not saved yet';
  const { type } = currentStep(state);
  const at = type === 'warm' ? 'the warm-up' : type === 'cool' ? 'the stretches' : `set ${comingSet(state)?.set ?? sets} of ${sets}`;
  return `${state.status === 'paused' ? 'Paused at' : 'At'} ${at}`;
}

/** A practice waiting to be finished or saved. */
function ResumeStrip() {
  const active = useLive(() => db.active.get('current'), []);
  if (!active) return null;
  const { plan, state } = active;
  return (
    <button className="strip" onClick={() => go('practice')}>
      <span>
        {whereAt(state, plan.rung.sets)}
        <b>{skillById(plan.skillId)?.name ?? plan.rung.name}</b>
      </span>
      <em>{state.status === 'finished' ? 'Review' : 'Resume'}</em>
    </button>
  );
}

export function App() {
  const [page = 'skills', id = ''] = useRoute();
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
  let tab: Tab | null = null;
  switch (page) {
    case 'practice':
      screen = <Practice />;
      break;
    case 'skill':
      screen = <Skill key={id} id={id} />;
      break;
    case 'log':
      screen = <Log />;
      tab = 'log';
      break;
    case 'settings':
      screen = <Settings />;
      tab = 'settings';
      break;
    default:
      screen = <Skills />;
      tab = 'skills';
  }

  return (
    <>
      {screen}
      {tab === 'skills' && <ResumeStrip />}
      {tab && <TabBar current={tab} />}
      <UpdateToast hidden={!tab} />
    </>
  );
}
