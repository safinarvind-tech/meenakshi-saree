/** Brand outline icons (shapes from Tabler Icons, MIT). Lucide no longer ships brand logos. */
type P = { className?: string };

function Svg({ className = "size-5", children }: P & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {children}
    </svg>
  );
}

export const WhatsAppIcon = ({ className }: P) => (
  <Svg className={className}>
    <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
    <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
  </Svg>
);

export const InstagramIcon = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" />
    <path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0-6 0" />
    <path d="M16.5 7.5v.01" />
  </Svg>
);

export const FacebookIcon = ({ className }: P) => (
  <Svg className={className}>
    <path d="M7 10v4h3v7h4v-7h3l1-4h-4V8a1 1 0 0 1 1-1h3V3h-3a5 5 0 0 0-5 5v2H7" />
  </Svg>
);

export const YouTubeIcon = ({ className }: P) => (
  <Svg className={className}>
    <path d="M2 8a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" />
    <path d="M10 9l5 3l-5 3z" />
  </Svg>
);
