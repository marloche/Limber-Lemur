import { go } from '../router';

const TABS = [
  { id: 'skills', label: 'Skills' },
  { id: 'log', label: 'Log' },
  { id: 'settings', label: 'Settings' },
] as const;

export type Tab = (typeof TABS)[number]['id'];

export function TabBar({ current }: { current: Tab }) {
  return (
    <nav className="tabs" aria-label="Main">
      {TABS.map((t) => (
        <button key={t.id} aria-current={current === t.id ? 'page' : undefined} onClick={() => go(t.id === 'skills' ? '/' : t.id)}>
          {t.label}
        </button>
      ))}
    </nav>
  );
}
