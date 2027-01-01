"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Bookmark,
  CalendarDays,
  CheckSquare,
  Code2,
  FolderKanban,
  Info,
  LayoutDashboard,
  List,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
  Sun,
  Ticket,
  User,
  X,
} from "lucide-react";

const groups = [
  {
    label: "OVERVIEW",
    items: [
      ["dashboard", "Dashboard", LayoutDashboard],
      ["calendar", "Calendar", CalendarDays],
      ["events", "All Events", List],
      ["challenge", "Coding Challenge", Code2],
    ],
  },
  {
    label: "MANAGEMENT",
    items: [
      ["projects", "Projects", FolderKanban],
      ["registrations", "Registrations", Ticket],
      ["tasks", "My Tasks", CheckSquare],
      ["bookmarks", "Bookmarks", Bookmark],
    ],
  },
  {
    label: "COMMUNICATION",
    items: [
      ["notifications", "Notifications", Bell],
      ["announcements", "Announcements", Megaphone],
    ],
  },
  {
    label: "ACCOUNT",
    items: [
      ["profile", "Profile", User],
      ["settings", "Settings", Settings],
      ["about", "About", Info],
    ],
  },
  {
    label: "ADMINISTRATION",
    adminOnly: true,
    items: [["admin", "Administration", Shield]],
  },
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
  const [collapsed, setCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeMenuRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const t = localStorage.getItem("theme");
      if (t) document.documentElement.dataset.theme = t;
      const dark = t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      setIsDark(dark);
      if (localStorage.getItem("hf:sidebar-collapsed") === "1") setCollapsed(true);
    } catch {}
  }, []);

  useEffect(() => {
    setOpen(false);
    setPendingPath(null);
  }, [path]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeMenuRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      menuButtonRef.current?.focus();
    };
  }, [open]);

  const activePath = pendingPath ?? path;
  const isNavigating = pendingPath !== null && pendingPath !== path;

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

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem("hf:sidebar-collapsed", next ? "1" : "0");
    } catch {}
  };

  const initials =
    userName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "HF";

  const renderNavContent = (isDesktopCollapsed: boolean, isMobile = false) => (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={`flex items-center border-b border-[var(--line)] py-3.5 ${
          isDesktopCollapsed ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <Link
          href="/"
          aria-label="HiveFive home"
          title="HiveFive"
          className="group flex items-center gap-2.5"
        >
          <span className="hex h-6 w-7 shrink-0 bg-[#ffb000] transition-transform duration-150 group-hover:scale-105" />
          {!isDesktopCollapsed && (
            <div>
              <span className="font-display block text-lg font-bold leading-none tracking-tight">HiveFive</span>
              <span className="mt-0.5 block text-[10px] font-medium tracking-wide text-[var(--muted)]">
                Event &amp; Deadline Hub
              </span>
            </div>
          )}
        </Link>

        {!isDesktopCollapsed && (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--card-muted)] hover:text-[var(--fg)] md:inline-flex"
          >
            <PanelLeftClose size={16} />
          </button>
        )}

        {isMobile && (
          <button
            ref={closeMenuRef}
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--card-muted)]"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {isDesktopCollapsed && (
        <div className="hidden justify-center border-b border-[var(--line)] py-2 md:flex">
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--card-muted)] hover:text-[var(--fg)]"
          >
            <PanelLeftOpen size={16} />
          </button>
        </div>
      )}

      <nav
        aria-label="Main navigation"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-2.5 py-4"
      >
        {groups
          .filter((g) => !("adminOnly" in g && g.adminOnly) || admin)
          .map((group) => (
            <div key={group.label} className="space-y-1">
              {!isDesktopCollapsed && (
                <p className="px-2.5 text-[10.5px] font-semibold tracking-wider text-[var(--muted)]/80">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map(([k, label, Icon]) => {
                  const target = `/${k}`;
                  const active = activePath.startsWith(target);
                  const isBell = k === "notifications" && unread > 0;
                  return (
                    <Link
                      key={k}
                      href={target}
                      prefetch={true}
                      title={isDesktopCollapsed ? label : undefined}
                      onClick={() => {
                        setOpen(false);
                        if (!path.startsWith(target)) setPendingPath(target);
                      }}
                      className={`hf-nav-item group relative ${active ? "active" : ""} ${
                        isDesktopCollapsed ? "justify-center px-2" : ""
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--accent)]"
                        />
                      )}
                      <Icon
                        size={16}
                        className={`shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                          active ? "text-[var(--accent)]" : ""
                        } ${isBell ? "hf-bell-ring text-[var(--accent)]" : ""}`}
                      />
                      {!isDesktopCollapsed && <span className="truncate">{label}</span>}
                      {k === "notifications" && unread > 0 && !isDesktopCollapsed && (
                        <span className="ml-auto rounded-full bg-red-600 px-1.5 py-0.5 text-[10.5px] font-bold leading-none text-white">
                          {unread > 99 ? "99+" : unread}
                        </span>
                      )}
                      {k === "notifications" && unread > 0 && isDesktopCollapsed && (
                        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-600" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
      </nav>

      <div className="mt-auto space-y-2 border-t border-[var(--line)] p-2.5">
        <button
          type="button"
          onClick={toggleTheme}
          title={isDesktopCollapsed ? (isDark ? "Light theme" : "Dark theme") : undefined}
          className={`hf-nav-item group ${isDesktopCollapsed ? "justify-center px-2" : ""}`}
        >
          {isDark ? (
            <Sun size={16} className="shrink-0 text-[var(--accent-2)] transition-transform group-hover:rotate-45" />
          ) : (
            <Moon size={16} className="shrink-0 transition-transform group-hover:-rotate-12" />
          )}
          {!isDesktopCollapsed && <span>{isDark ? "Light theme" : "Dark theme"}</span>}
        </button>

        <div
          className={`flex items-center rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/60 p-2 ${
            isDesktopCollapsed ? "flex-col gap-2" : "gap-2.5"
          }`}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-[var(--accent)]/30"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--soft)] text-xs font-bold text-[var(--soft-fg)]">
              {initials}
            </div>
          )}
          {!isDesktopCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold leading-tight">{userName}</p>
              <p className="truncate text-[11px] capitalize text-[var(--muted)]">{userRole}</p>
            </div>
          )}
          <form action={logoutAction}>
            <button
              type="submit"
              title="Log out"
              aria-label="Log out"
              className="rounded-md p-1.5 text-[var(--muted)] transition hover:bg-[var(--card)] hover:text-red-500"
            >
              <LogOut size={15} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {isNavigating && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[var(--soft)]"
        >
          <div className="hf-nav-progress h-full w-full bg-gradient-to-r from-[var(--accent)] via-[var(--accent-2)] to-[var(--accent)]" />
        </div>
      )}

      {/* Mobile sticky top bar */}
      <header className="hf-glass sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--line)] px-4 md:hidden">
        <Link href="/" aria-label="HiveFive home" className="font-display flex items-center gap-2 text-lg font-bold">
          <span className="hex h-5 w-6 bg-[#ffb000]" />
          <span>HiveFive</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="relative rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--card-muted)] hover:text-[var(--fg)]"
          >
            <Bell size={19} className={unread > 0 ? "hf-bell-ring text-[var(--accent)]" : ""} />
            {unread > 0 && <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-red-600" />}
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--card-muted)] hover:text-[var(--fg)]"
          >
            {isDark ? <Sun size={19} className="text-[var(--accent-2)]" /> : <Moon size={19} />}
          </button>
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-label="Open menu"
            className="rounded-lg p-2 text-[var(--fg)] hover:bg-[var(--card-muted)]"
          >
            <Menu size={21} />
          </button>
        </div>
      </header>

      {/* Mobile slide-over drawer */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal={open ? true : undefined}
        aria-hidden={!open}
        aria-label="Navigation menu"
        inert={!open}
        className={`fixed inset-0 z-50 transition-[opacity,visibility] duration-200 md:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0 delay-200"
        }`}
      >
        <button
          type="button"
          aria-label="Close menu"
          tabIndex={open ? 0 : -1}
          onClick={() => setOpen(false)}
          className="absolute inset-0 h-full w-full cursor-default bg-black/55 backdrop-blur-xs"
        />
        <aside
          className={`hf-glass absolute inset-y-0 left-0 z-10 h-dvh w-72 max-w-[85vw] border-r border-[var(--line)] shadow-2xl transition-transform duration-200 ease-out ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {renderNavContent(false, true)}
          </aside>
      </div>

      {/* Desktop sticky collapsible sidebar */}
      <aside
        className={`hf-glass hidden overflow-hidden md:sticky md:top-0 md:flex md:h-dvh md:shrink-0 md:flex-col md:border-r md:border-[var(--line)] md:transition-[width] md:duration-200 ${
          collapsed ? "md:w-[74px]" : "md:w-64"
        }`}
      >
        {renderNavContent(collapsed)}
      </aside>
    </>
  );
}
