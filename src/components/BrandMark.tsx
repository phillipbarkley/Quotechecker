export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <img
      src="/app-icon.png"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      style={{ borderRadius: Math.round(size * 0.28), display: "block" }}
    />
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
