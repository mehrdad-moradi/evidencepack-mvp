/**
 * Inline SVG icon set (stroke style, currentColor). No icon dependency.
 * Paths are simple geometric shapes drawn for this project.
 */
const PATHS: Record<string, React.ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>
  ),
  gaps: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6" />
      <path d="M12 16.5h.01" />
    </>
  ),
  documents: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6M9 17h4" />
    </>
  ),
  extraction: (
    <>
      <path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z" />
      <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
    </>
  ),
  traceability: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="12" cy="18" r="2.5" />
      <path d="M8.2 7.2l2.3 8M15.8 7.2l-2.3 8M8.5 6h7" />
    </>
  ),
  checklist: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4a3 3 0 0 1 6 0" />
      <path d="M9 12l2 2 4-4" />
      <path d="M9 17h6" />
    </>
  ),
  risk: (
    <>
      <path d="M12 3l9 16H3z" />
      <path d="M12 10v4" />
      <path d="M12 17h.01" />
    </>
  ),
  standards: (
    <>
      <path d="M5 4a2 2 0 0 1 2-2h12v18H7a2 2 0 0 0-2 2z" />
      <path d="M5 18a2 2 0 0 1 2-2h12" />
    </>
  ),
  declaration: (
    <>
      <path d="M12 3l7 3v5c0 5-3.2 8.2-7 10-3.8-1.8-7-5-7-10V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  export: (
    <>
      <path d="M12 4v11" />
      <path d="M7 11l5 5 5-5" />
      <path d="M4 20h16" />
    </>
  ),
  activity: (
    <>
      <path d="M3 12h4l3-7 4 14 3-7h4" />
    </>
  ),
  landing: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1.5 1.5" />
      <path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6L12.5 17.5" />
    </>
  ),
  quote: (
    <>
      <path d="M5 17c0-4 2-7 6-8l.5 1.5C9.6 11.4 8.8 12.6 8.6 14H11v6H5z" />
      <path d="M13 17c0-4 2-7 6-8l.5 1.5c-1.9.9-2.7 2.1-2.9 3.5H19v6h-6z" />
    </>
  ),
  scale: (
    <>
      <path d="M12 4v16M6 20h12" />
      <path d="M12 6L5 6l-2.5 6a4.5 4.5 0 0 0 5 0zM12 6l7 0 2.5 6a4.5 4.5 0 0 1-5 0z" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.3-5.6" />
      <path d="M20 3v5h-5" />
    </>
  ),
  factory: (
    <>
      <path d="M3 21V10l6 4v-4l6 4V5h4v16z" />
      <path d="M7 17h.01M12 17h.01M17 17h.01" />
    </>
  ),
  truck: (
    <>
      <path d="M2 6h12v11H2zM14 10h4l4 4v3h-8" />
      <circle cx="6.5" cy="17.5" r="1.8" />
      <circle cx="17.5" cy="17.5" r="1.8" />
    </>
  ),
  puzzle: (
    <>
      <path d="M9 4a2 2 0 1 1 4 0h4v5a2 2 0 1 0 0 4v7h-5a2 2 0 1 1-4 0H4v-5a2 2 0 1 0 0-4V4z" />
    </>
  ),
  wrench: (
    <>
      <path d="M14.5 6.5a4 4 0 0 1 5.6-3.6l-3 3 1.4 2.8 3.3-.7a4 4 0 0 1-5.3 4.5L7 22l-3-3 9.5-9.5a4 4 0 0 1 1-3z" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v5c0 5-3.2 8.2-7 10-3.8-1.8-7-5-7-10V6z" />
      <path d="M12 8v4M12 15.5h.01" />
    </>
  ),
  check: <path d="M4 12.5l5 5L20 6.5" />,
  arrow: (
    <>
      <path d="M4 12h15" />
      <path d="M13 5l7 7-7 7" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  folder: (
    <>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="5" r="2.5" />
      <path d="M6 16.5v-4a3 3 0 0 1 3-3h6a3 3 0 0 0 3-3" />
    </>
  ),
  languages: (
    <>
      <path d="M4 6h9M8.5 4v2c0 4-2.5 7.5-5.5 9.5M6 9.5c1.2 2.8 3.6 5.2 6.5 6.5" />
      <path d="M12.5 20l4.5-9 4.5 9M14.2 16.5h5.6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  cloud: (
    <>
      <path d="M6.5 19h11a4.5 4.5 0 0 0 .9-8.9A6 6 0 0 0 6.7 8.3 4.8 4.8 0 0 0 6.5 19z" />
    </>
  ),
};

export type IconName = keyof typeof PATHS;

export default function Icon({
  name, size = 18, className,
}: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

/** Brand mark: a document with a check, in a rounded square. */
export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
      className="brand-mark-svg"
    >
      <rect width="40" height="40" rx="10" fill="#0e7c6b" />
      <path
        d="M13 9h9l5 5v17H13z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M22 9v5h5" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
      <path
        d="M16.5 22.5l2.6 2.6 4.4-4.6"
        fill="none"
        stroke="#ffd166"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Circular completeness ring with centred percentage (pure SVG). */
export function ScoreRing({
  score, size = 96, stroke = 9, dark = false,
}: { score: number; size?: number; stroke?: number; dark?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, score));
  return (
    <div
      className={`score-ring-svg${dark ? ' dark' : ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Completeness score ${clamped} percent`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={dark ? 'rgba(255,255,255,0.16)' : '#e4e9ef'} strokeWidth={stroke}
        />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="#14a085" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (clamped / 100) * c}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="ring-progress"
        />
      </svg>
      <span className="ring-label">{clamped}%</span>
    </div>
  );
}
