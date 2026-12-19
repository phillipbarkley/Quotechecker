"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function MobileCtaBar() {
  const pathname = usePathname();
  const [heroVisible, setHeroVisible] = useState(true);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    if (pathname !== "/") return;
    const heroActions = document.querySelector(".simple-home .btn-hero");
    const footer = document.querySelector(".site-footer");
    const observers: IntersectionObserver[] = [];

    if (heroActions) {
      const heroObserver = new IntersectionObserver(
        ([entry]) => setHeroVisible(Boolean(entry?.isIntersecting)),
        { threshold: 0.15 },
      );
      heroObserver.observe(heroActions);
      observers.push(heroObserver);
    } else {
      setHeroVisible(false);
    }

    if (footer) {
      const footerObserver = new IntersectionObserver(
        ([entry]) => setFooterVisible(Boolean(entry?.isIntersecting)),
        { threshold: 0.2 },
      );
      footerObserver.observe(footer);
      observers.push(footerObserver);
    }

    return () => observers.forEach((observer) => observer.disconnect());
  }, [pathname]);

  if (pathname !== "/") return null;

  const hidden = heroVisible || footerVisible;

  return (
    <div className={`mobile-cta-bar${hidden ? " is-hidden" : ""}`} role="region" aria-label="Quick actions">
      <Link className="btn btn-primary" href="/submit">
        Check a Quote Free
      </Link>
      <Link className="btn btn-ghost" href="/estimate">
        Fair Price Lookup
      </Link>
    </div>
  );
}
