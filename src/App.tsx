import { useEffect } from 'react';
import { getPrefs } from './db/db';
import { useLive } from './db/useLive';
import { setMuted } from './player/audio';
import { setVibration } from './player/haptics';
import { useRoute } from './router';
import { AllSkills } from './screens/AllSkills';
import { Home } from './screens/Home';
import { Log } from './screens/Log';
import { Practice } from './screens/Practice';
import { Settings } from './screens/Settings';
import { Skill } from './screens/Skill';
import { useUpdateNotice } from './ui/useUpdateNotice';

export function App() {
  const [page, id = ''] = useRoute();
  const prefs = useLive(() => getPrefs(), []);
  const notice = useUpdateNotice();

  useEffect(() => {
    if (!prefs) return;
    setMuted(!prefs.sound);
    setVibration(prefs.vibration);
  }, [prefs]);

  switch (page) {
    case 'practice':
      return <Practice />;
    case 'skill':
      return <Skill key={id} id={id} />;
    case 'all':
      return <AllSkills />;
    case 'log':
      return <Log notice={notice} />;
    case 'settings':
      return <Settings notice={notice} />;
    default:
      return <Home notice={notice} />;
  }
}
