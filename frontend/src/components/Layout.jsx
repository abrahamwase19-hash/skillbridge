import { AlertCircle, Bell, CheckCircle2, Info, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';
import BrandLogo from './BrandLogo';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const TOAST_STYLES = {
  success: {
    wrap: 'border-emerald-200 bg-white',
    iconWrap: 'bg-emerald-50 text-emerald-600',
    Icon: CheckCircle2,
  },
  error: {
    wrap: 'border-rose-200 bg-white',
    iconWrap: 'bg-rose-50 text-rose-600',
    Icon: AlertCircle,
  },
  warning: {
    wrap: 'border-amber-200 bg-white',
    iconWrap: 'bg-amber-50 text-amber-600',
    Icon: AlertCircle,
  },
  info: {
    wrap: 'border-emerald-200 bg-white',
    iconWrap: 'bg-emerald-50 text-emerald-600',
    Icon: Info,
  },
};

export default function Layout({ children }) {
  const { isAuthenticated } = useAuth();
  const { toast: wsToast, dismissToast } = useNotifications();
  const { toasts, removeToast } = useToast();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  const handleToggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileSidebarOpen((v) => !v);
    } else {
      setDesktopCollapsed((v) => !v);
    }
  };

  const toastStack = (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {wsToast && (
        <div className="pointer-events-auto rounded-2xl border border-emerald-200 bg-white p-4 shadow-xl ring-1 ring-slate-900/5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900">{wsToast.title}</p>
              <p className="mt-0.5 text-xs text-slate-600">{wsToast.message}</p>
              <Link
                to="/notifications"
                onClick={dismissToast}
                className="mt-2 inline-block text-xs font-semibold text-emerald-600 hover:underline"
              >
                View notifications &rarr;
              </Link>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {toasts.map((t) => {
        const style = TOAST_STYLES[t.variant] || TOAST_STYLES.info;
        const Icon = style.Icon;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-2xl border p-4 shadow-xl ring-1 ring-slate-900/5 ${style.wrap}`}
          >
            <div className="flex items-start gap-3">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.iconWrap}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900">{t.title}</p>
                {t.message && <p className="mt-0.5 text-xs text-slate-600">{t.message}</p>}
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close toast"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );

  if (isAuthenticated) {
    return (
      <div className="flex min-h-screen bg-[#f4f6f9]">
        <Sidebar
          openMobile={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          collapsed={desktopCollapsed}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <Navbar onToggleSidebar={handleToggleSidebar} />
          {toastStack}
          <main className="flex-1 overflow-x-clip">{children}</main>
          <footer className="border-t border-slate-200/80 bg-white px-6 py-3.5 text-xs text-slate-400">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
              <span>&copy; {new Date().getFullYear()} FindBack Campus Operations</span>
              <span className="font-mono text-[11px]">6-Factor AI Engine &bull; RBAC Secured</span>
            </div>
          </footer>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f6f9]">
      <Navbar />
      {toastStack}
      <main className="flex-1 overflow-x-clip">{children}</main>

      <footer className="border-t border-slate-200/90 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo showSubtitle />
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-500">
                Multi-factor AI lost-and-found indexing with privacy-preserving verification and
                human-in-the-loop custody handover for campus security and student services.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Platform</h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li>
                  <Link to="/browse" className="hover:text-emerald-600">
                    Browse Lost &amp; Found
                  </Link>
                </li>
                <li>
                  <Link to="/report-lost" className="hover:text-emerald-600">
                    Report a Lost Item
                  </Link>
                </li>
                <li>
                  <Link to="/report-found" className="hover:text-emerald-600">
                    Report a Found Item
                  </Link>
                </li>
                <li>
                  <Link to="/matches" className="hover:text-emerald-600">
                    AI Match Explorer
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Trust &amp; Custody
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Moderator-verified ownership
                </li>
                <li>Hidden verification identifiers</li>
                <li>Immutable audit trail logging</li>
                <li>Campus Security Desk integration</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row">
            <span>&copy; {new Date().getFullYear()} FindBack Campus Operations. All rights reserved.</span>
            <span className="font-mono text-[11px]">6-Factor AI Engine &bull; RBAC Secured</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
