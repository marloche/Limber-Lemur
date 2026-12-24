import { go } from '../router';
import { TabIcons } from './icons';

const TABS = [
  { id: 'routines', label: 'Routines', icon: TabIcons.routines },
  { id: 'library', label: 'Library', icon: TabIcons.library },
  { id: 'log', label: 'Log', icon: TabIcons.log },
  { id: 'settings', label: 'Settings', icon: TabIcons.settings },
] as const;

export function TabBar({ current }: { current: string }) {
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map((t) => (
        <button
          key={t.id}
          className="tab"
          aria-current={current === t.id ? 'page' : undefined}
          onClick={() => go(t.id === 'routines' ? '/' : t.id)}
        >
          {t.icon}
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
