const FAQS = [
  {
    q: "Do drivers pay QuoteChecker?",
    a: "No. Drivers pay a $0 fee. QuoteChecker does not charge drivers to check a quote, look up a fair-price range, or collect local shop bids.",
  },
  {
    q: "How does paying the shop directly work?",
    a: "You compare local shop bids, pick the shop you want, and pay that shop directly after you approve their written estimate. QuoteChecker never collects repair payments.",
  },
  {
    q: "Are the estimates binding?",
    a: "No. Fair-price ranges and scorecards are illustrative regional benchmarks. They are informational only, not a diagnosis or a binding quote. The shop you choose confirms the final price in writing.",
  },
  {
    q: "How do IE and OC shops join during launch?",
    a: "Independent shops in the Inland Empire and Orange County can join free during launch. Claim a profile or sign up for free local quote alerts on the Repair Shops page. There are zero listing or monthly fees during launch.",
  },
  {
    q: "What happens to my information?",
    a: "QuoteChecker uses your quote, vehicle, and city details to show benchmarks and match nearby shops when you ask for bids. Shop alert signups are used to contact that shop about local quote requests. We do not sell personal information.",
  },
] as const;

export function FaqAccordion() {
  return (
    <section className="card faq-card" aria-label="Quick FAQ">
      <h2 className="guide-title">Quick FAQ</h2>
      <div className="faq-list">
        {FAQS.map((item) => (
          <details className="faq-item" key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
