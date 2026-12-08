/** The Noonshift mark: a clock ring with the sun at twelve and the hand swinging up to meet it. */
export function NovaMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <path d="M21.3 7.2 A11 11 0 1 1 10.7 7.2" stroke="#3ee6b0" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M16 18 V12.4" stroke="#e6efeb" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M16 18 L10.6 21.4" stroke="#e6efeb" strokeOpacity="0.4" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="16" cy="5.4" r="3.6" fill="#f5b942" />
    </svg>
  );
}
