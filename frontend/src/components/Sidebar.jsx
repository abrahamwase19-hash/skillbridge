import {
  Bell,
  FileCheck2,
  FileSearch,
  LayoutDashboard,
  LogOut,
  PackageCheck,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import BrandLogo from './BrandLogo';

export default function Sidebar({ openMobile, onCloseMobile, collapsed }) {
  const { user, isStaff, isAdmin, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();

  const initials = (user?.full_name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleLogout = () => {
    logout();
    onCloseMobile?.();
    navigate('/');
  };

  const sections = [
    {
      heading: 'GENERAL',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/browse', label: 'Browse Catalog', icon: Search },
        { to: '/matches', label: 'AI Matches', icon: Sparkles, badge: 'AI', badgeStyle: 'bg-emerald-500/20 text-emerald-300' },
        { to: '/claims', label: 'Ownership Claims', icon: FileCheck2 },
      ],
    },
    {
      heading: 'REPORTING',
      items: [
        { to: '/report-lost', label: 'Report Lost Item', icon: FileSearch },
        { to: '/report-found', label: 'Report Found Item', icon: PackageCheck, badge: 'New', badgeStyle: 'bg-emerald-500 text-white' },
      ],
    },
    {
      heading: 'APPS',
      items: [
        {
          to: '/notifications',
          label: 'Notifications',
          icon: Bell,
          badge: unreadCount > 0 ? String(unreadCount > 99 ? '99+' : unreadCount) : null,
          badgeStyle: 'bg-rose-500 text-white',
        },
        { to: '/profile', label: 'Profile & Security', icon: User },
      ],
    },
    ...(isStaff
      ? [
          {
            heading: isAdmin ? 'ADMINISTRATION' : 'MODERATION',
            items: [
              { to: '/admin', label: 'Operations', icon: Shield, end: true },
              { to: '/admin/reports', label: 'Report Moderation', icon: ShieldAlert },
              ...(isAdmin ? [{ to: '/admin/users', label: 'User Management', icon: Users }] : []),
            ],
          },
        ]
      : []),
  ];

  const linkClass = ({ isActive }) =>
    `group relative flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${
      isActive
        ? 'bg-white/10 text-white font-semibold'
        : 'text-slate-300/85 hover:bg-white/5 hover:text-white'
    }`;

  const renderNav = (isMobile = false) => (
    <div className="flex h-full flex-col bg-[#1b2430] text-slate-300 select-none">
      {/* Brand Header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4">
        <Link to="/dashboard" onClick={onCloseMobile} className="focus:outline-none">
          <BrandLogo dark />
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5" aria-label="Workspace navigation">
        {sections.map((section) => (
          <div key={section.heading}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400/75">
                {section.heading}
              </p>
            )}
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onCloseMobile}
                    className={linkClass}
                    title={collapsed ? item.label : undefined}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#10b981]"
                          />
                        )}
                        <span className="flex min-w-0 items-center gap-3">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-[#10b981]' : 'text-slate-400 group-hover:text-slate-200'
                            }`}
                          />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </span>
                        {!collapsed && item.badge && (
                          <span
                            className={`ml-2 shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${item.badgeStyle}`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Pinned User Footer */}
      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-2.5 py-2">
          <Link
            to="/profile"
            onClick={onCloseMobile}
            className="flex min-w-0 items-center gap-2.5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#10b981] text-xs font-bold text-white">
              {initials}
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{user?.full_name}</p>
                <p className="truncate text-[11px] capitalize text-slate-400">
                  {user?.role?.name || 'user'}
                </p>
              </div>
            )}
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-800/40 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        } transition-all duration-200`}
      >
        <div className="sticky top-0 h-screen">{renderNav(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {openMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[80vw] shadow-2xl">{renderNav(true)}</div>
        </div>
      )}
    </>
  );
}
