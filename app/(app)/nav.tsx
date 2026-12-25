"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Bookmark,
  CalendarDays,
  CheckSquare,
  FolderKanban,
  Info,
  LayoutDashboard,
  List,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Settings,
  Shield,
  Sun,
  Ticket,
  User,
  X,
} from "lucide-react";

const items = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["calendar", "Calendar", CalendarDays],
  ["events", "All events", List],
  ["projects", "Projects", FolderKanban],
  ["registrations", "Registrations", Ticket],
  ["tasks", "My tasks", CheckSquare],
  ["bookmarks", "Bookmarks", Bookmark],
  ["notifications", "Notifications", Bell],
  ["announcements", "Announcements", Megaphone],
  ["profile", "Profile", User],
  ["settings", "Settings", Settings],
  ["about", "About", Info],
  ["admin", "Administration", Shield],
] as const;

type NavProps = {
  unread: number;
  admin: boolean;
  userName: string;
  userRole: string;
  avatarUrl: string | null;
  logoutAction: () => Promise<void>;
};

export default function Nav({ unread, admin, userName, userRole, avatarUrl, logoutAction }: NavProps) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    try {
      const t = localStorage.getItem("theme");
      if (t) document.documentElement.dataset.theme = t;
      const dark = t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      setIsDark(dark);
    } catch {}
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  const toggleTheme = () => {
    const el = document.documentElement;
    const dark = el.dataset.theme ? el.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    el.dataset.theme = next;
    setIsDark(!dark);
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "HF";

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-3 py-4">
        <Link href="/" aria-label="HiveFive home" className="font-display flex items-center gap-2.5 text-xl font-bold tracking-tight hover:opacity-85">
          <span className="hex h-6 w-7 shrink-0 bg-amber-400" />
          <span>HiveFive</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
          className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--card-muted)] md:hidden"
        >
          <X size={20} />
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-4">
        {items
          .filter(([k]) => k !== "admin" || admin)
          .map(([k, label, Icon]) => {
            const active = path.startsWith(`/${k}`);
            return (
              <Link
                key={k}
                href={`/${k}`}
                onClick={() => setOpen(false)}
                className={`hf-nav-item ${active ? "active" : ""}`}
              >
                <Icon size={18} className="shrink-0" />
                <span className="truncate">{label}</span>
                {k === "notifications" && unread > 0 && (
                  <span className="ml-auto rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold leading-none text-white">
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </Link>
            );
          })}

        <div className="my-2 border-t border-[var(--line)] pt-2">
          <button type="button" onClick={toggleTheme} className="hf-nav-item">
            {isDark ? <Sun size={18} className="shrink-0" /> : <Moon size={18} className="shrink-0" />}
            <span>{isDark ? "Light mode" : "Dark mode"}</span>
          </button>
        </div>
      </nav>

      <div className="mt-auto border-t border-[var(--line)] p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-[var(--card-muted)] p-2.5">
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400/20 text-xs font-bold text-amber-600 dark:text-amber-300">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold leading-tight">{userName}</p>
            <p className="truncate text-xs capitalize text-[var(--muted)]">{userRole}</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Log out"
              aria-label="Log out"
              className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--card)] hover:text-red-500"
            >
              <LogOut size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile sticky top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--line)] bg-[var(--card)]/95 px-4 backdrop-blur-md md:hidden">
        <Link href="/" aria-label="HiveFive home" className="font-display flex items-center gap-2 text-lg font-bold">
          <span className="hex h-5 w-6 bg-amber-400" />
          <span>HiveFive</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="relative rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--card-muted)] hover:text-[var(--fg)]"
          >
            <Bell size={20} />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-red-600" />
            )}
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--card-muted)] hover:text-[var(--fg)]"
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-label="Open menu"
            className="rounded-lg p-2 text-[var(--fg)] hover:bg-[var(--card-muted)]"
          >
            <Menu size={22} />
          </button>
        </div>
      </header>

      {/* Mobile slide-over drawer */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setOpen(false)} />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-[var(--line)] bg-[var(--card)] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop sticky sidebar */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-[var(--line)] md:bg-[var(--card)]">
        {navContent}
      </aside>
    </>
  );
}
