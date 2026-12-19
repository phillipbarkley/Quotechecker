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
      </nav>
    );
  }
  return (
    <nav className="nav-pills">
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
