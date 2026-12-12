import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const BASE_PROPS = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

export const BookIcon = (props: IconProps) => (
  <svg {...BASE_PROPS} {...props}>
    <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
    <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3" />
    <path d="M9 7.5h6" />
  </svg>
);

export const SearchIcon = (props: IconProps) => (
  <svg {...BASE_PROPS} {...props}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4-4" />
  </svg>
);

export const PlusIcon = (props: IconProps) => (
  <svg {...BASE_PROPS} {...props}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const ShareIcon = (props: IconProps) => (
  <svg {...BASE_PROPS} {...props}>
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="6" r="2.5" />
    <circle cx="18" cy="18" r="2.5" />
    <path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" />
  </svg>
);

export const UserIcon = (props: IconProps) => (
  <svg {...BASE_PROPS} {...props}>
    <circle cx="12" cy="8.5" r="3.5" />
    <path d="M5 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5" />
  </svg>
);

export const ClockIcon = (props: IconProps) => (
  <svg {...BASE_PROPS} {...props}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

export const UsersIcon = (props: IconProps) => (
  <svg {...BASE_PROPS} {...props}>
    <circle cx="9" cy="8.5" r="3" />
    <path d="M3.5 19c.6-3 2.8-4.7 5.5-4.7s4.9 1.7 5.5 4.7" />
    <path d="M16 6a3 3 0 0 1 0 5.5M17.5 14.5c1.8.5 3 2 3.5 4.5" />
  </svg>
);

export const DownloadIcon = (props: IconProps) => (
  <svg {...BASE_PROPS} {...props}>
    <path d="M12 4v11" />
    <path d="m7.5 11 4.5 4.5 4.5-4.5" />
    <path d="M5 19.5h14" />
  </svg>
);
