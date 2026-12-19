"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function MobileCtaBar() {
  const pathname = usePathname();
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    if (pathname !== "/") return;
    const footer = document.querySelector(".site-footer");
    if (!footer) return;
    const observer = new IntersectionObserver(
      ([entry]) => setFooterVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0.2 },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [pathname]);

  if (pathname !== "/") return null;

  return (
    <div className={`mobile-cta-bar${footerVisible ? " is-hidden" : ""}`} role="region" aria-label="Quick actions">
      <Link className="btn btn-primary" href="/submit">
        Check a Quote Free
      </Link>
      <Link className="btn btn-ghost" href="/estimate">
        Fair Price Lookup
      </Link>
    </div>
  );
}
