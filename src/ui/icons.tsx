// Original line icons, 24×24, drawn in currentColor.

const common = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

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
      <path d="M4 8h9M19 8h1M4 16h1M11 16h9" />
      <circle cx="16" cy="8" r="2.6" />
      <circle cx="8" cy="16" r="2.6" />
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
  plus: (
    <svg {...common}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  up: (
    <svg {...common}>
      <path d="M6 14l6-6 6 6" />
    </svg>
  ),
  down: (
    <svg {...common}>
      <path d="M6 10l6 6 6-6" />
    </svg>
  ),
  pen: (
    <svg {...common}>
      <path d="M4 20l1-4.5L16 4.5 19.5 8 8.5 19z" />
    </svg>
  ),
  share: (
    <svg {...common}>
      <path d="M12 15V3.5M8 7l4-4 4 4M6 11H5v9.5h14V11h-1" />
    </svg>
  ),
};
