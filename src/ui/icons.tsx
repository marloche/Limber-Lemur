import type { ReactNode } from 'react';
import type { Category } from '../types';

// Original line icons, 24×24, drawn in currentColor.

const common = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const CATEGORY_PATHS: Record<Category, ReactNode> = {
  // two chevrons rising off the floor
  push: (
    <>
      <path d="M3 20h18" />
      <path d="M7 14l5-5 5 5" />
      <path d="M7 9l5-5 5 5" />
    </>
  ),
  // a bar overhead with an arrow pulling up to it
  pull: (
    <>
      <path d="M3 4h18" />
      <path d="M12 20V8" />
      <path d="M8 12l4-4 4 4" />
    </>
  ),
  // a bent leg: hip, knee, ankle, foot
  legs: (
    <>
      <path d="M9 3l5 8-5 7" />
      <path d="M9 18h6" />
      <circle cx="14" cy="11" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  // rings around a center
  core: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.8" fill="currentColor" />
    </>
  ),
  // a circling arrow
  mobility: (
    <>
      <path d="M20 12a8 8 0 1 1-3-6.2" />
      <path d="M17 2.5v3.8h-3.8" />
    </>
  ),
  // a long arc reaching end to end
  stretch: (
    <>
      <path d="M4 18c2-9 14-9 16 0" />
      <circle cx="4" cy="18" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="20" cy="18" r="1.6" fill="currentColor" stroke="none" />
    </>
  ),
};

export function CategoryIcon({ category }: { category: Category }) {
  return <svg {...common}>{CATEGORY_PATHS[category]}</svg>;
}

export const TabIcons = {
  routines: (
    <svg {...common}>
      <path d="M8 6h12M8 12h12M8 18h12" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </svg>
  ),
  library: (
    <svg {...common}>
      <path d="M4 4h6v16H4zM14 4l5 1-3 15-5-1z" />
    </svg>
  ),
  log: (
    <svg {...common}>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  ),
  settings: (
    <svg {...common}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
    </svg>
  ),
};

export const Icon = {
  close: (
    <svg {...common}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  back: (
    <svg {...common}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  ),
  prev: (
    <svg {...common}>
      <path d="M6 5v14M19 5l-9 7 9 7z" />
    </svg>
  ),
  next: (
    <svg {...common}>
      <path d="M18 5v14M5 5l9 7-9 7z" />
    </svg>
  ),
  soundOn: (
    <svg {...common}>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11" />
    </svg>
  ),
  soundOff: (
    <svg {...common}>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M17 9l5 6M22 9l-5 6" />
    </svg>
  ),
  search: (
    <svg {...common}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  ),
};
