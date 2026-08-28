"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

const links = [
  { href: "/#clases", label: "Clases" },
  { href: "/#membresias", label: "Membresías" },
  { href: "/#ubicacion", label: "Ubicación" },
];

export type HeaderUser = {
  name: string;
  email: string;
  avatarUrl: string | null;
};

export function SiteHeader({ user }: { user: HeaderUser | null }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-colors duration-300",
        scrolled
          ? "border-b border-border/70 bg-background/70 backdrop-blur-xl backdrop-saturate-150"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="pressable text-lg font-extrabold tracking-tight"
        >
          POWER<span className="text-brand">FIT</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-3 py-2 text-sm text-muted transition-colors hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link
                href="/app"
                className="pressable flex items-center gap-2 rounded-full border border-border bg-surface/60 py-1 pl-1 pr-3 backdrop-blur-md transition-colors hover:bg-surface"
              >
                <Avatar user={user} />
                <span className="max-w-32 truncate text-sm font-medium">
                  {firstName(user.name)}
                </span>
              </Link>
              <Link
                href="/app"
                className="pressable rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
              >
                Mi portal
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/ingresar"
                className="rounded-full px-3 py-2 text-sm text-muted transition-colors hover:text-foreground"
              >
                Ingresar
              </Link>
              <Link
                href="/registro"
                className="pressable rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
              >
                Únete
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

function initials(user: HeaderUser) {
  const src = user.name?.trim() || user.email;
  const parts = src.split(/\s+/).filter(Boolean);
  const chars = parts.length > 1 ? parts[0][0] + parts[1][0] : src.slice(0, 2);
  return chars.toUpperCase();
}

function Avatar({ user }: { user: HeaderUser }) {
  const [broken, setBroken] = useState(false);

  if (user.avatarUrl && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.avatarUrl}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className="h-7 w-7 rounded-full object-cover"
      />
    );
  }

  return (
    <span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-xs font-bold text-brand-foreground">
      {initials(user)}
    </span>
  );
}
