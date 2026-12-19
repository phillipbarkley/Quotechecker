export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#1E6BFF" />
      <path d="M20.2 6.5 11 19.2h6.1L15.4 29.5 25.2 16.2h-6.2L20.2 6.5Z" fill="#fff" />
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`wordmark${compact ? " compact" : ""}`}>
      <span>Quote</span>
      <span className="wordmark-check">Checker</span>
    </div>
  );
}
