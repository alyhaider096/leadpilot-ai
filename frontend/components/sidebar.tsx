"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  Bot,
  ChevronRight,
  CircleHelp,
  Compass,
  LayoutDashboard,
  Columns3,
  Menu,
  Search,
  Settings2,
  LogOut,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const navItems = [
  { label: "Overview", href: "/overview", icon: LayoutDashboard },
  { label: "Leads", href: "/leads", icon: Search },
  { label: "Discover", href: "/discovery", icon: Compass },
  { label: "Pipeline", href: "/pipeline", icon: Columns3 },
  { label: "Draft review", href: "/drafts", icon: Activity },
  { label: "AI Team", href: "/agents", icon: Bot },
  { label: "Deliverability", href: "/deliverability", icon: Activity },
  { label: "Settings", href: "/settings", icon: Settings2 },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<{ organization: { name: string }; user: { email: string } } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).then(setAccount).catch(() => setAccount(null));
  }, [pathname]);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAccount(null);
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      <div className="mobile-bar">
        <Link
          href="/overview"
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
          <Link href="/overview" className="brand" onClick={() => setOpen(false)}>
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
            <strong>{account?.organization.name ?? "LeadPilot workspace"}</strong>
            <span>{account?.user.email ?? "Sign in to save leads"}</span>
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
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          {account ? <button type="button" className="nav-link signout-link" onClick={signOut}><LogOut size={18} />Sign out</button> : <Link className="nav-link" href="/login">Sign in</Link>}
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
