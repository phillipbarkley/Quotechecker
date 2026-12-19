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

    let cancelled = false;
    const observers: IntersectionObserver[] = [];
    let mutation: MutationObserver | null = null;

    function watchFooter() {
      const footer = document.querySelector(".site-footer");
      if (!footer) return;
      const footerObserver = new IntersectionObserver(
        ([entry]) => setFooterVisible(Boolean(entry?.isIntersecting)),
        { threshold: 0.2 },
      );
      footerObserver.observe(footer);
      observers.push(footerObserver);
    }

    function watchHero(heroActions: Element) {
      const heroObserver = new IntersectionObserver(
        ([entry]) => setHeroVisible(Boolean(entry?.isIntersecting)),
        { threshold: 0.2 },
      );
      heroObserver.observe(heroActions);
      observers.push(heroObserver);
    }

    function attach() {
      if (cancelled) return true;
      const heroButtons = document.querySelectorAll(".simple-home .btn-hero");
      const heroActions = heroButtons[heroButtons.length - 1];
      if (!heroActions) return false;
      watchHero(heroActions);
      watchFooter();
      return true;
    }

    if (!attach()) {
      mutation = new MutationObserver(() => {
        if (attach()) mutation?.disconnect();
      });
      mutation.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      cancelled = true;
      mutation?.disconnect();
      observers.forEach((observer) => observer.disconnect());
    };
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
