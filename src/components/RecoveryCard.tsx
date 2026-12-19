import Link from "next/link";

export function RecoveryCard({
  title,
  detail,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
}: {
  title: string;
  detail: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <section className="card empty-state">
      <h1 className="card-title">{title}</h1>
      <p className="muted">{detail}</p>
      <Link className="btn btn-hero btn-primary" href={primaryHref}>
        {primaryLabel}
      </Link>
      {secondaryHref && secondaryLabel ? (
        <Link className="btn btn-hero btn-ghost" href={secondaryHref}>
          {secondaryLabel}
        </Link>
      ) : null}
    </section>
  );
}
