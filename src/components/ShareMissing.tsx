import Link from "next/link";
import { publicSubmitPath } from "@/lib/public-url";

export function ShareMissing({ referral }: { referral?: string }) {
  const submitHref = publicSubmitPath(referral);
  return (
    <section className="card share-missing">
      <p className="eyebrow">Overcharge Scorecard</p>
      <h1>This scorecard link is missing or expired.</h1>
      <p className="muted">
        The shared QuoteChecker scorecard could not be opened. You can still check a repair quote for free. Drivers pay a
        $0 Driver Fee and Pay the Shop Directly.
      </p>
      <Link className="btn btn-hero btn-primary" href={submitHref}>
        Got a repair quote? Check yours free →
      </Link>
    </section>
  );
}
