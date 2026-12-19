"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BottomNav, TopActions } from "@/components/AppNav";
import { BrandMark, Wordmark } from "@/components/BrandMark";
import { useLang } from "@/components/LanguageProvider";
import { MobileCtaBar } from "@/components/MobileCtaBar";

export function Disclaimer() {
  const { tx } = useLang();
  return <p className="disclaimer">{tx("disclaimer")}</p>;
}

const NAV = [
  { href: "/", label: "Home" },
  { href: "/estimate", label: "Fair Price" },
  { href: "/submit", label: "Submit Quote" },
  { href: "/feed", label: "Live Feed" },
  { href: "/shops", label: "Repair Shops" },
];

export function AppShell({
  children,
  wide = false,
  hideNav = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
  hideNav?: boolean;
}) {
  const { lang, setLang } = useLang();
  const pathname = usePathname();
  return (
    <div className={`app-shell${wide ? " wide" : ""}${pathname === "/" ? " has-mobile-cta" : ""}`}>
      <header className="topbar">
        <Link href="/" className="brand">
          <BrandMark />
          <Wordmark />
        </Link>
        <div className="top-right">
          <nav className="desktop-nav" aria-label="Primary">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className={pathname === item.href ? "active" : ""}>
                {item.label}
              </Link>
            ))}
          </nav>
          <button className="nav-text-btn" type="button" onClick={() => setLang(lang === "en" ? "es" : "en")}>
            {lang === "en" ? "ES" : "EN"}
          </button>
          <TopActions />
        </div>
      </header>
      <main className="page-main">{children}</main>
      <Disclaimer />
      <footer className="site-footer">
        <Link href="/cost">Repair Costs</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
      </footer>
      {hideNav ? null : <MobileCtaBar />}
      {hideNav ? null : <BottomNav />}
    </div>
  );
}
