import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowLeftRight,
  BookOpen,
  ChartColumn,
  LayoutDashboard,
  LayoutTemplate,
  LifeBuoy,
  LogOut,
  Menu,
  RotateCcw,
  ScrollText,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { ROLE_LABELS, canManageAdmins, canViewAudit, canViewReports, canViewSettings, canViewSupport } from '../lib/permissions';
import type { Role } from '../lib/types';
import { Avatar } from './ui';

type NavItem = {
  to: string;
  label: string;
  icon: ComponentType<{ size?: number | string; strokeWidth?: number }>;
  end?: boolean;
  visible: (role: Role | undefined) => boolean;
};

const NAV_SECTIONS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, visible: () => true }],
  },
  {
    label: 'Operations',
    items: [
      { to: '/payments', label: 'Payment monitoring', icon: Wallet, visible: () => true },
      { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight, visible: () => true },
      { to: '/refunds', label: 'Refunds', icon: RotateCcw, visible: canViewReports },
      { to: '/deliveries', label: 'Deliveries', icon: Send, visible: () => true },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/collections', label: 'Collections', icon: BookOpen, visible: () => true },
      { to: '/templates', label: 'Templates', icon: LayoutTemplate, visible: () => true },
    ],
  },
  {
    label: 'Customers',
    items: [
      { to: '/users', label: 'Users', icon: Users, visible: () => true },
      { to: '/support', label: 'Support inbox', icon: LifeBuoy, visible: canViewSupport },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/reports', label: 'Financial reports', icon: ChartColumn, visible: canViewReports },
      { to: '/audit-logs', label: 'Audit logs', icon: ScrollText, visible: canViewAudit },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/admins', label: 'Staff & roles', icon: ShieldCheck, visible: canManageAdmins },
      { to: '/settings', label: 'Platform settings', icon: Settings, visible: canViewSettings },
    ],
  },
];

function healthUrl(): string {
  const base = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api/v1';
  if (/^https?:\/\//.test(base)) {
    return `${new URL(base).origin}/health`;
  }
  return '/health';
}

export function Layout() {
  const { user, role, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState<string | null>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let cancelled = false;
    fetch(healthUrl())
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!cancelled && payload?.data?.mode) setMode(payload.data.mode as string);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const currentLabel =
    NAV_SECTIONS.flatMap((section) => section.items).find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
    )?.label ?? 'Dashboard';

  if (!user) return null;

  return (
    <div className="app-shell">
      <button
        type="button"
        className={`nav-scrim ${menuOpen ? 'nav-scrim-open' : ''}`}
        aria-label="Close navigation"
        onClick={() => setMenuOpen(false)}
      />
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-head">
          <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-seal">GHS</span>
            <span className="brand-copy">
              <strong>UbuntuPay</strong>
              <small>Operations</small>
            </span>
          </Link>
          <button className="sidebar-close" type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_SECTIONS.map((section) => {
            const items = section.items.filter((item) => item.visible(role));
            if (items.length === 0) return null;
            return (
              <div className="nav-section" key={section.label}>
                <div className="nav-section-label">{section.label}</div>
                {items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                  >
                    <item.icon size={18} strokeWidth={1.9} />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-user">
            <Avatar name={user.fullName} size="sm" />
            <div className="sidebar-user-copy">
              <strong>{user.fullName}</strong>
              <span>{ROLE_LABELS[user.role]}</span>
            </div>
            <button className="logout-btn" type="button" onClick={() => void logout()} title="Sign out" aria-label="Sign out">
              <LogOut size={16} />
            </button>
          </div>
          <div className="sidebar-motto">
            <Sparkles size={13} /> Send. Celebrate. Connect.
          </div>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button className="menu-btn" type="button" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
              <Menu size={20} />
            </button>
            <div className="breadcrumb">
              <span>UbuntuPay</span>
              <span className="breadcrumb-sep">/</span>
              <strong>{currentLabel}</strong>
            </div>
          </div>
          <div className="topbar-right">
            {mode ? (
              <span className={`mode-chip ${mode === 'simulation' ? 'mode-chip-sim' : 'mode-chip-live'}`}>
                <span className="mode-dot" />
                {mode === 'simulation' ? 'Simulation mode' : 'Live payments'}
              </span>
            ) : null}
            <div className="topbar-user">
              <Avatar name={user.fullName} size="sm" />
              <div className="topbar-user-copy">
                <strong>{user.fullName}</strong>
                <span>{ROLE_LABELS[user.role]}</span>
              </div>
            </div>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
