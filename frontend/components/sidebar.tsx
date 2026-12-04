"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  Bot,
  ChevronRight,
  CircleHelp,
  LayoutDashboard,
  Menu,
  Search,
  Settings2,
  X,
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Leads", href: "/leads", icon: Search },
  { label: "AI Team", href: "/agents", icon: Bot },
  { label: "Deliverability", href: "/deliverability", icon: Activity },
  { label: "Settings", href: "/settings", icon: Settings2 },
];

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="mobile-bar">
        <Link
          href="/"
          className="brand brand-mobile"
          onClick={() => setOpen(false)}
        >
          <span className="brand-mark">
            <span />
          </span>
          <span>
            LeadPilot<span className="brand-ai">AI</span>
          </span>
        </Link>
        <button
          className="icon-button"
          type="button"
          aria-label="Open navigation"
          onClick={() => setOpen(true)}
        >
          <Menu size={23} />
        </button>
      </div>

      {open && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <Link href="/" className="brand" onClick={() => setOpen(false)}>
            <span className="brand-mark">
              <span />
            </span>
            <span>
              LeadPilot<span className="brand-ai">AI</span>
            </span>
          </Link>
          <button
            className="icon-button mobile-close"
            type="button"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-avatar">LP</div>
          <div className="workspace-copy">
            <strong>My workspace</strong>
            <span>Project setup</span>
          </div>
          <ChevronRight size={16} />
        </div>

        <nav className="nav" aria-label="Main navigation">
          <div className="nav-label">WORKSPACE</div>
          {navItems.map(({ label, href, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`nav-link ${active ? "nav-link-active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <Icon size={19} strokeWidth={1.9} />
                <span>{label}</span>
                {label === "Leads" && <span className="nav-soon">Soon</span>}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <CircleHelp size={18} />
            <div>
              <strong>Building your workspace</strong>
              <span>Connect lead data next.</span>
            </div>
          </div>
          <div className="sidebar-footnote">LeadPilot AI · Early build</div>
        </div>
      </aside>
    </>
  );
}
