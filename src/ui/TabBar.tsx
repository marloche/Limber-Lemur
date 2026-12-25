import { go } from '../router';
import { TabIcons } from './icons';

const TABS = [
  { id: 'skills', label: 'Skills', icon: TabIcons.skills },
  { id: 'log', label: 'Log', icon: TabIcons.log },
  { id: 'settings', label: 'Settings', icon: TabIcons.settings },
] as const;

export type Tab = (typeof TABS)[number]['id'];

export function TabBar({ current }: { current: Tab }) {
  return (
    <nav className="tabs" aria-label="Main">
      {TABS.map((t) => (
        <button key={t.id} aria-current={current === t.id ? 'page' : undefined} onClick={() => go(t.id === 'skills' ? '/' : t.id)}>
          {t.icon}
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
