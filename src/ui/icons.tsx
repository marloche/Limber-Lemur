// Original line icons, drawn in currentColor.

const common = {
  width: 28,
  height: 28,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export const Icon = {
  close: (
    <svg {...common}>
      <path d="M5 5L19 19M19 5L5 19" />
    </svg>
  ),
  back: (
    <svg {...common}>
      <path d="M15 4L7 12L15 20" />
    </svg>
  ),
  more: (
    <svg {...common} width={18} height={18} strokeWidth={3.4}>
      <path d="M9 4L17 12L9 20" />
    </svg>
  ),
  soundOn: (
    <svg {...common}>
      <path d="M4 9.500V14.500H8L13 19V5L8 9.500ZM16.500 9C18 10.500 18 13.500 16.500 15M19 6.500C22 9.500 22 14.500 19 17.500" />
    </svg>
  ),
  soundOff: (
    <svg {...common}>
      <path d="M4 9.500V14.500H8L13 19V5L8 9.500ZM17 9.500L22 14.500M22 9.500L17 14.500" />
    </svg>
  ),
  tick: (
    <svg {...common} width={24} height={24} strokeWidth={4}>
      <path d="M6 12.500L10.500 17L18 8" />
    </svg>
  ),
  share: (
    <svg {...common} width={22} height={22}>
      <path d="M12 15V3.500M8 7L12 3L16 7M6 11H5V20.500H19V11H18" />
    </svg>
  ),
};
