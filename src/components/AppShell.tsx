"use client";

import Link from "next/link";
import { BottomNav, TopActions } from "@/components/AppNav";
import { BrandMark, Wordmark } from "@/components/BrandMark";
import { useLang } from "@/components/LanguageProvider";

export function Disclaimer() {
  const { tx } = useLang();
  return <p className="disclaimer">{tx("disclaimer")}</p>;
}

export function AppShell({
  children,
  wide = false,
  hideNav = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
  hideNav?: boolean;
}) {
  const { lang, setLang, tx } = useLang();
  return (
    <div className={`app-shell${wide ? " wide" : ""}`}>
      <header className="topbar">
        <Link href="/" className="brand">
          <BrandMark />
          <div>
            <Wordmark />
            <div className="brand-sub">Overcharge scorecard + local reverse bids</div>
          </div>
        </Link>
        <div className="top-right">
          <nav className="desktop-nav">
            <Link href="/">{tx("scan")}</Link>
            <Link href="/feed">{tx("feed")}</Link>
            <Link href="/jobs">{tx("bids")}</Link>
            <Link href="/garage">{tx("garage")}</Link>
            <Link href="/mechanics">Mechanics</Link>
            <Link href="/broker">{tx("brokerOps")}</Link>
          </nav>
          <button className="nav-text-btn" type="button" onClick={() => setLang(lang === "en" ? "es" : "en")}>
            {lang === "en" ? "ES" : "EN"}
          </button>
          <TopActions />
        </div>
      </header>
      {children}
      <Disclaimer />
      <footer className="site-footer">
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
      </footer>
      {hideNav ? null : <BottomNav />}
    </div>
  );
}
