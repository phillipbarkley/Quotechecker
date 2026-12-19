"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  const [unreadCount, setUnreadCount] = useState(0);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    let active = true;
    fetch("/api/notifications?limit=1")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.unreadCount === "number") {
          setUnreadCount(data.unreadCount);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, pathname]);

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
      </nav>
    );
  }
  return (
    <nav className="nav-pills">
      <Link
        href="/notifications"
        className="notif-bell"
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" />
          <path d="M9 17a3 3 0 0 0 6 0" />
        </svg>
        {unreadCount > 0 ? <span className="notif-badge">{unreadCount > 99 ? "99+" : unreadCount}</span> : null}
      </Link>
      <Link href={user.role === "mechanic" ? "/pro/dashboard" : "/jobs"}>{user.avatarInitials}</Link>
      <button className="nav-text-btn" type="button" onClick={logout}>
        Log out
      </button>
    </nav>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Home" },
    { href: "/estimate", label: "Price" },
    { href: "/submit", label: "Submit" },
    { href: "/feed", label: "Feed" },
    { href: "/shops", label: "Shops" },
  ];

  return (
    <nav className="bottom-nav" aria-label="Primary">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className={pathname === item.href ? "active" : ""}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
