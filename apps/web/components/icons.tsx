"use client";

/**
 * Inline SVG icon set.
 *
 * Deliberately not a package dependency — these are the only ~20 icons the app
 * uses, and inlining them avoids shipping an icon library for that.
 * All use `currentColor` so they inherit text colour from their container.
 */

type IconProps = { className?: string; size?: number };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export const IconDashboard = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
);

export const IconUsers = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export const IconUser = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
  </svg>
);

export const IconBriefcase = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </svg>
);

export const IconTarget = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" />
  </svg>
);

export const IconFileText = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" />
    <path d="M16 13H8M16 17H8M10 9H8" />
  </svg>
);

export const IconWallet = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" /><path d="M3 5v14a2 2 0 0 0 2 2h16v-5" /><path d="M18 12a2 2 0 0 0 0 4h4v-4z" />
  </svg>
);

export const IconReceipt = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" />
    <path d="M8 8h8M8 12h8M8 16h5" />
  </svg>
);

export const IconTrendingUp = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" />
  </svg>
);

export const IconChart = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <path d="M3 3v18h18" /><rect x="7" y="12" width="3" height="6" rx="1" />
    <rect x="12.5" y="8" width="3" height="10" rx="1" /><rect x="18" y="4" width="3" height="14" rx="1" />
  </svg>
);

export const IconSettings = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

export const IconChevronDown = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><polyline points="6 9 12 15 18 9" /></svg>
);

export const IconArrowRight = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
);

export const IconArrowLeft = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
);

export const IconDownload = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

export const IconUpload = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

export const IconPlus = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
);

export const IconSearch = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
);

export const IconCalendar = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

export const IconRefresh = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);

export const IconMore = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="12" r="1" /><circle cx="12" cy="5" r="1" /><circle cx="12" cy="19" r="1" />
  </svg>
);

export const IconMenu = ({ className, size = 20 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);

export const IconX = ({ className, size = 20 }: IconProps) => (
  <svg {...base(size)} className={className}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
);

export const IconCheck = ({ className, size = 16 }: IconProps) => (
  <svg {...base(size)} className={className}><polyline points="20 6 9 17 4 12" /></svg>
);

export const IconGraduation = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <path d="M22 10L12 5 2 10l10 5 10-5z" /><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5" />
  </svg>
);

export const IconDollar = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="12" r="10" /><path d="M12 6v12M14.5 9.5a2.5 2.5 0 0 0-2.5-1.5c-1.4 0-2.5.9-2.5 2s1.1 2 2.5 2 2.5.9 2.5 2-1.1 2-2.5 2a2.5 2.5 0 0 1-2.5-1.5" />
  </svg>
);

export const IconClipboard = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <rect x="4" y="4" width="16" height="18" rx="2" /><rect x="8.5" y="2" width="7" height="4" rx="1.2" />
    <path d="M8 12h8M8 16h5" />
  </svg>
);

export const IconHandshake = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <path d="M2 12l5-4 4 3 3-3 4 4" /><path d="M2 12l3 6 5 2 3-2" /><path d="M22 12l-3 6-5 2" />
    <path d="M11 11l-3 4 3 3 3-3-2-3" />
  </svg>
);

export const IconAward = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="8" r="6" /><path d="M8.5 13.5L7 22l5-3 5 3-1.5-8.5" />
  </svg>
);

export const IconBuilding = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <rect x="4" y="2" width="16" height="20" rx="1.5" /><path d="M9 22v-4h6v4" />
    <path d="M8 6h1M12 6h1M16 6h1M8 10h1M12 10h1M16 10h1M8 14h1M12 14h1M16 14h1" />
  </svg>
);

export const IconLock = ({ className, size = 18 }: IconProps) => (
  <svg {...base(size)} className={className}>
    <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);
