const HIGHLIGHTS = [
  {
    title: "$0 Driver Fee",
    detail: "Drivers never pay QuoteChecker.",
  },
  {
    title: "Free for IE & OC Shops During Launch",
    detail: "Claim your profile and bid on local driver quotes with zero listing or monthly fees during launch.",
  },
  {
    title: "Pay the Shop Directly",
    detail: "QuoteChecker never collects repair payments. Drivers pick their shop and pay them directly.",
  },
] as const;

export function TrustHighlights({ audience = "driver" }: { audience?: "driver" | "shop" }) {
  return (
    <section className="trust-highlights" aria-label="Why QuoteChecker is safe to use">
      <p className="section-label">{audience === "shop" ? "Launch terms for shops" : "Clear terms for drivers and shops"}</p>
      <div className="trust-grid">
        {HIGHLIGHTS.map((item) => (
          <article className="trust-card" key={item.title}>
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </article>
        ))}
      </div>
      <p className="trust-disclaimer">
        Informational benchmark based on regional repair data, not a diagnosis or binding quote.
      </p>
    </section>
  );
}
