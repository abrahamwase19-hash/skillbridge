import {
  ArrowUpRight,
  Bell,
  CheckCircle,
  FileSearch,
  LayoutDashboard,
  PlusCircle,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { claimsAPI, itemsAPI, matchesAPI } from '../api/endpoints';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const { unreadCount, notifications } = useNotifications();
  const toast = useToast();
  const [lostItems, setLostItems] = useState([]);
  const [foundItems, setFoundItems] = useState([]);
  const [lostTotal, setLostTotal] = useState(0);
  const [foundTotal, setFoundTotal] = useState(0);
  const [matches, setMatches] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      itemsAPI.listLost({ mine: true, page_size: 5 }),
      itemsAPI.listFound({ mine: true, page_size: 5 }),
      matchesAPI.list({ mine: true }),
      claimsAPI.list({ mine: true }),
    ])
      .then(([lRes, fRes, mRes, cRes]) => {
        const lostList = lRes.data.items || [];
        const foundList = fRes.data.items || [];
        setLostItems(lostList);
        setFoundItems(foundList);
        setLostTotal(lRes.data.total ?? lostList.length);
        setFoundTotal(fRes.data.total ?? foundList.length);
        setMatches(mRes.data || []);
        setClaims(cRes.data || []);
      })
      .catch(() => toast.error('Dashboard error', 'Unable to load your workspace data.'))
      .finally(() => setLoading(false));
  }, []);

  const kpis = [
    {
      label: 'My Lost Reports',
      value: lostTotal,
      icon: FileSearch,
      barColor: 'bg-rose-500',
      tone: 'bg-rose-50 text-rose-600 ring-rose-600/15',
      to: '/browse',
    },
    {
      label: 'My Found Reports',
      value: foundTotal,
      icon: CheckCircle,
      barColor: 'bg-[#10b981]',
      tone: 'bg-emerald-50 text-emerald-600 ring-emerald-600/15',
      to: '/browse',
    },
    {
      label: 'AI Possible Matches',
      value: matches.length,
      icon: Sparkles,
      barColor: 'bg-sky-500',
      tone: 'bg-sky-50 text-sky-600 ring-sky-600/15',
      to: '/matches',
    },
    {
      label: 'Unread Alerts',
      value: unreadCount,
      icon: Bell,
      barColor: 'bg-amber-500',
      tone: 'bg-amber-50 text-amber-600 ring-amber-600/15',
      to: '/notifications',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
      <PageHeader
        kicker="PERSONAL WORKSPACE"
        title={`Welcome back, ${user?.full_name}`}
        description="Track your reported items, inspect AI match candidates, and follow claim verification."
        icon={LayoutDashboard}
        actions={
          <>
            <Link to="/report-lost" className="btn-secondary !py-2 text-xs">
              <PlusCircle className="h-4 w-4 text-rose-600" /> Report Lost
            </Link>
            <Link to="/report-found" className="btn-accent !py-2 text-xs">
              <PlusCircle className="h-4 w-4" /> Report Found
            </Link>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link key={k.label} to={k.to} className="card-interactive block p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {k.label}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ring-1 ring-inset ${k.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between">
                <p className="font-mono text-3xl font-extrabold tabular-nums text-slate-900">
                  {k.value}
                </p>
                <ArrowUpRight className="h-4 w-4 text-slate-300" />
              </div>
              <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${k.barColor}`} style={{ width: k.value > 0 ? '68%' : '14%' }} />
              </div>
            </Link>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card h-64 animate-pulse bg-slate-100" />
          <div className="card h-64 animate-pulse bg-slate-100" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Possible Matches */}
          <div className="card p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Recent AI Matches</h2>
                <p className="text-xs text-slate-500">Top similarity candidates for your reports</p>
              </div>
              <Link to="/matches" className="text-xs font-semibold text-indigo-600 hover:underline">
                View all &rarr;
              </Link>
            </div>

            {matches.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                No AI matches detected for your reports yet.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {matches.slice(0, 4).map((m) => (
                  <Link
                    key={m.id}
                    to="/matches"
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition hover:border-indigo-200 hover:bg-indigo-50/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {m.lost_item?.item_name} &harr; {m.found_item?.item_name}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {m.explanation?.summary}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
                      {m.match_percentage}%
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* My Reports & Claims */}
          <div className="card p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Report &amp; Claim History</h2>
                <p className="text-xs text-slate-500">Latest submissions and verification status</p>
              </div>
              <Link to="/claims" className="text-xs font-semibold text-indigo-600 hover:underline">
                Manage claims &rarr;
              </Link>
            </div>

            {lostItems.length === 0 && foundItems.length === 0 && claims.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                You have not submitted any reports or claims yet.
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {[...lostItems, ...foundItems].slice(0, 4).map((item) => (
                  <Link
                    key={`${item.item_type}-${item.id}`}
                    to={`/items/${item.item_type}/${item.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3 transition hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{item.item_name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {item.location_name} &bull; <span className="font-mono">{item.item_date}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <StatusBadge status={item.item_type} />
                      <StatusBadge status={item.status} />
                    </div>
                  </Link>
                ))}

                {claims.slice(0, 2).map((c) => (
                  <Link
                    key={c.id}
                    to="/claims"
                    className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/70 bg-amber-50/40 p-3 transition hover:bg-amber-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        Claim: {c.found_item_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        Submitted {new Date(c.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {notifications.length > 0 ? (
        <div className="card p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Latest Notifications</h2>
            <Link to="/notifications" className="text-xs font-semibold text-indigo-600 hover:underline">
              Open inbox &rarr;
            </Link>
          </div>
          <div className="mt-2 divide-y divide-slate-100">
            {notifications.slice(0, 3).map((n) => (
              <div key={n.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                <div>
                  <span className="font-semibold text-slate-900">{n.title}: </span>
                  <span className="text-slate-600">{n.message}</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400">
                  {new Date(n.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        !loading && (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="You will receive real-time alerts here whenever AI finds a candidate match or a moderator reviews your claim."
          />
        )
      )}
    </div>
  );
}
