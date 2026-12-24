"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Bookmark, CalendarDays, CheckSquare, FolderKanban, LayoutDashboard, List, Megaphone, Menu, Moon, Settings, Shield, Ticket, User } from "lucide-react";

const items = [["dashboard","Dashboard",LayoutDashboard],["calendar","Calendar",CalendarDays],["events","All events",List],
  ["projects","Projects",FolderKanban],["registrations","My registrations",Ticket],["tasks","My tasks",CheckSquare],["bookmarks","Bookmarks",Bookmark],
  ["notifications","Notifications",Bell],["announcements","Announcements",Megaphone],["profile","Profile",User],["settings","Settings",Settings],["admin","Administration",Shield]] as const;

export default function Nav({ unread, admin }: { unread: number; admin: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => { try { const t = localStorage.getItem("theme"); if (t) document.documentElement.dataset.theme = t; } catch {} }, []);
  const toggle = () => {
    const el = document.documentElement;
    const dark = el.dataset.theme ? el.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    el.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", el.dataset.theme); } catch {}
  };
  return (
    <>
      <div className="flex gap-2 md:hidden">
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu" className="nav-item"><Menu size={20} /></button>
      </div>
      <nav className={`${open ? "flex" : "hidden"} w-full flex-col gap-0.5 md:flex`}>
        {items.filter(([k]) => k !== "admin" || admin).map(([k, label, Icon]) =>
          <Link key={k} href={`/${k}`} onClick={() => setOpen(false)} className={`nav-item ${path.startsWith(`/${k}`) ? "active" : ""}`}>
            <Icon size={18} />{label}{k === "notifications" && unread > 0 && <span className="badge">{unread}</span>}</Link>)}
        <button onClick={toggle} className="nav-item"><Moon size={18} />Light / dark</button>
      </nav>
    </>
  );
}
