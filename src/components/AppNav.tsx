"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "@/components/LanguageProvider";
import type { PublicUser } from "@/lib/types";

export function useSession() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [ready, setReady] = useState(false);

  async function refresh() {
    const res = await fetch("/api/auth/me");
    const data = await res.json();
    setUser(data.user ?? null);
    setReady(true);
    return data.user ?? null;
  }

  useEffect(() => {
    refresh().catch(() => setReady(true));
  }, []);

  return { user, ready, refresh, setUser };
}

export function TopActions() {
  const { user, ready } = useSession();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (!ready) return <span className="muted"> </span>;
  if (!user) {
    return (
      <nav className="nav-pills">
        <Link href="/login">Log in</Link>
        <Link href="/signup">Sign up</Link>
      </nav>
    );
  }
  return (
    <nav className="nav-pills">
      <Link href={user.role === "mechanic" ? "/pro/dashboard" : "/profile"}>{user.avatarInitials}</Link>
      <button className="nav-text-btn" type="button" onClick={logout}>
        Log out
      </button>
    </nav>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useSession();
  const { tx } = useLang();
  const [bidCount, setBidCount] = useState(0);
  const jobsHref = user?.role === "mechanic" ? "/pro/dashboard" : "/jobs";
  const items = [
    { href: "/", label: tx("scan") },
    { href: "/feed", label: tx("feed") },
    { href: jobsHref, label: tx("bids") },
    { href: "/garage", label: tx("garage") },
  ];

  useEffect(() => {
    if (!user || user.role !== "driver") return;
    fetch("/api/jobs?mine=1")
      .then((res) => res.json())
      .then((data) => {
        const count = (data.jobs ?? []).reduce((sum: number, job: { bids?: unknown[] }) => sum + (job.bids?.length ?? 0), 0);
        setBidCount(count);
      })
      .catch(() => undefined);
  }, [user]);

  return (
    <nav className="bottom-nav">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className={pathname === item.href ? "active" : ""}>
          {item.label}
          {item.href === jobsHref && bidCount > 0 ? <span className="nav-badge">{bidCount}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
