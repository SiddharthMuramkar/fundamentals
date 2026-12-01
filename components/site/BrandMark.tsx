/** Brand mark: a framed price–yield curve. Uses currentColor + --blue only. */
export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="shrink-0">
      <rect x="1" y="1" width="22" height="22" rx="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 6.5C7 14.5 11 17.5 19 18" fill="none" stroke="var(--blue)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
