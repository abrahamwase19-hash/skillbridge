import {
  Activity,
  CheckCircle2,
  Download,
  FileWarning,
  FolderPlus,
  History,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminAPI, categoriesAPI, matchesAPI } from '../api/endpoints';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEFAULT_WEIGHTS = {
  text: 0.25,
  category: 0.15,
  color: 0.1,
  image: 0.3,
  location: 0.1,
  date: 0.1,
};

const WEIGHT_META = {
  text: { label: 'Text & Synonyms', color: 'bg-[#10b981]', dot: 'bg-[#10b981]', badge: 'text-emerald-700 bg-emerald-50' },
  image: { label: 'OpenCV Visual', color: 'bg-sky-500', dot: 'bg-sky-500', badge: 'text-sky-700 bg-sky-50' },
  category: { label: 'Category Tree', color: 'bg-indigo-500', dot: 'bg-indigo-500', badge: 'text-indigo-700 bg-indigo-50' },
  color: { label: 'Color Family', color: 'bg-amber-500', dot: 'bg-amber-500', badge: 'text-amber-700 bg-amber-50' },
  location: { label: 'Campus Geo', color: 'bg-violet-500', dot: 'bg-violet-500', badge: 'text-violet-700 bg-violet-50' },
  date: { label: 'Date Decay', color: 'bg-rose-500', dot: 'bg-rose-500', badge: 'text-rose-700 bg-rose-50' },
};

const CHART_TOOLTIP_STYLE = {
  borderRadius: '12px',
  border: '1px solid #e2e8f0',
  backgroundColor: '#ffffff',
  boxShadow: '0 12px 28px -8px rgba(15, 23, 42, 0.12)',
  fontSize: '12px',
};

const ACTIVITY_COLORS = [
  'bg-emerald-500',
  'bg-sky-500',
  'bg-indigo-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-teal-600',
];

function MiniSparkBars({ bars, colorClass }) {
  return (
    <div className="flex h-9 items-end gap-1" aria-hidden="true">
      {bars.map((h, i) => (
        <span
          key={i}
          className={`w-1.5 rounded-t-sm ${colorClass}`}
          style={{ height: `${h}%`, opacity: 0.45 + (i / bars.length) * 0.55 }}
        />
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [weights, setWeights] = useState(null);
  const [evalMetrics, setEvalMetrics] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [chartTab, setChartTab] = useState('monthly');
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);
  const [weightMsg, setWeightMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [statsRes, weightsRes, evalRes] = await Promise.all([
        adminAPI.stats(),
        matchesAPI.getWeights(),
        matchesAPI.evaluate(45),
      ]);
      setStats(statsRes.data);
      setWeights(weightsRes.data);
      setEvalMetrics(evalRes.data);
      if (isAdmin) {
        const [logsRes, catsRes] = await Promise.all([
          adminAPI.auditLogs(20),
          categoriesAPI.list(),
        ]);
        setAuditLogs(logsRes.data || []);
        setCategories(catsRes.data || []);
      }
    } catch {
      toast.error('Load error', 'Unable to load administrative analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [isAdmin]);

  const weightSum = weights
    ? Object.values(weights).reduce((acc, v) => acc + (Number(v) || 0), 0)
    : 0;
  const weightSumValid = Math.abs(weightSum - 1.0) <= 0.01;

  const handleSaveWeights = async (e) => {
    e.preventDefault();
    setWeightMsg('');
    try {
      const numeric = Object.fromEntries(
        Object.entries(weights).map(([k, v]) => [k, Number(v)])
      );
      await matchesAPI.updateWeights(numeric);
      const evalRes = await matchesAPI.evaluate(45);
      setEvalMetrics(evalRes.data);
      setWeightMsg('AI weights updated & benchmark re-evaluated.');
      toast.success('Weights updated', 'AI matching configuration saved and re-evaluated.');
    } catch (err) {
      const msg = err.response?.data?.detail || 'Weights must sum to 1.00.';
      setWeightMsg(msg);
      toast.error('Invalid weights', msg);
    }
  };

  const handleRecompute = async () => {
    setRecomputing(true);
    try {
      const { data } = await matchesAPI.recompute();
      const msg = `Recomputed AI matches: ${data.matches_evaluated_above_threshold} active matches above threshold.`;
      setWeightMsg(msg);
      toast.success('Recomputation complete', msg);
      loadAll();
    } catch {
      toast.error('Recomputation failed', 'Unable to recompute matches.');
    } finally {
      setRecomputing(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const token = localStorage.getItem('findback_access_token');
      const res = await fetch(adminAPI.exportCsvUrl(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'findback_reports_export.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV exported', 'Campus reports export downloaded.');
    } catch {
      toast.error('Export failed', 'Could not export CSV report.');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSavingCat(true);
    try {
      const { data } = await categoriesAPI.create({
        name: newCatName.trim(),
        description: newCatDesc.trim() || null,
      });
      setCategories((prev) => [...prev, data]);
      setNewCatName('');
      setNewCatDesc('');
      toast.success('Category added', `"${data.name}" is now available in report forms.`);
    } catch (err) {
      toast.error('Create failed', err.response?.data?.detail || 'Could not create category.');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    try {
      await categoriesAPI.remove(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      toast.success('Category removed', `"${cat.name}" deleted.`);
    } catch (err) {
      toast.error('Delete blocked', err.response?.data?.detail || 'Category cannot be deleted.');
    }
  };

  if (loading || !stats) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        <div className="h-20 animate-pulse rounded-2xl bg-white" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-white" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card h-80 animate-pulse bg-white lg:col-span-8" />
          <div className="card h-80 animate-pulse bg-white lg:col-span-4" />
        </div>
      </div>
    );
  }

  const recoveryRate =
    stats.kpis.total_found_items > 0
      ? Math.round((stats.kpis.successful_recoveries / stats.kpis.total_found_items) * 100)
      : 0;
  const totalReports = stats.kpis.total_lost_items + stats.kpis.total_found_items;

  const sparkCards = [
    {
      label: 'Total Users',
      value: stats.kpis.total_users,
      sub: 'Registered campus accounts',
      icon: Users,
      iconStyle: 'bg-emerald-50 text-emerald-600',
      sparkColor: 'bg-emerald-500',
      bars: [35, 50, 42, 68, 60, 82, 95],
      to: isAdmin ? '/admin/users' : null,
    },
    {
      label: 'Lost Items',
      value: stats.kpis.total_lost_items,
      sub: 'Active lost reports',
      icon: FileWarning,
      iconStyle: 'bg-sky-50 text-sky-600',
      sparkColor: 'bg-sky-500',
      bars: [45, 62, 55, 70, 64, 78, 86],
      to: '/admin/reports',
    },
    {
      label: 'Found Items',
      value: stats.kpis.total_found_items,
      sub: 'Logged campus custody',
      icon: Activity,
      iconStyle: 'bg-amber-50 text-amber-600',
      sparkColor: 'bg-amber-400',
      bars: [40, 58, 72, 65, 80, 74, 90],
      to: '/admin/reports',
    },
  ];

  const progressCards = [
    {
      label: 'Recoveries',
      value: stats.kpis.successful_recoveries,
      sub: `Custody Recovery Ratio: ${recoveryRate}%`,
      pct: Math.min(Math.max(recoveryRate, 15), 100),
      barColor: 'bg-[#10b981]',
      icon: CheckCircle2,
      iconStyle: 'bg-emerald-50 text-emerald-600',
      to: '/claims',
    },
    {
      label: 'Pending Claims',
      value: stats.kpis.pending_claims,
      sub: 'Awaiting staff verification',
      pct: stats.kpis.pending_claims > 0 ? Math.min(stats.kpis.pending_claims * 18, 100) : 12,
      barColor: 'bg-rose-500',
      icon: ShieldAlert,
      iconStyle: 'bg-rose-50 text-rose-600',
      to: '/claims',
    },
    {
      label: 'AI Matches',
      value: stats.kpis.ai_possible_matches,
      sub: evalMetrics ? `Benchmark F1-Score: ${(evalMetrics.f1_score * 100).toFixed(1)}%` : 'Scored candidate pairs',
      pct: evalMetrics ? Math.round(evalMetrics.f1_score * 100) : 80,
      barColor: 'bg-indigo-500',
      icon: Sparkles,
      iconStyle: 'bg-indigo-50 text-indigo-600',
      to: '/matches',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
      <PageHeader
        kicker="OVERVIEW"
        title={isAdmin ? 'Admin Analytics & System Control' : 'Moderator Operations Dashboard'}
        description="Monitor campus recovery metrics, verify ownership claims, moderate reports, and calibrate AI matching weights."
        icon={Shield}
        actions={
          <>
            <Link to="/admin/reports" className="btn-secondary !py-2 text-xs">
              Report Moderation
            </Link>
            <Link to="/claims" className="btn-secondary !py-2 text-xs">
              Claim Queue
            </Link>
            {isAdmin && (
              <>
                <Link to="/admin/users" className="btn-secondary !py-2 text-xs">
                  User Management
                </Link>
                <button type="button" onClick={handleExportCsv} className="btn-accent !py-2 text-xs">
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </>
            )}
          </>
        }
      />

      {/* Row 1: Sparkline KPI Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {sparkCards.map((k) => {
          const Icon = k.icon;
          const body = (
            <div className="card-interactive flex items-center justify-between gap-4 p-5">
              <div className="flex items-start gap-3.5">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${k.iconStyle}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {k.label}
                  </p>
                  <p className="mt-0.5 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
                    {k.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{k.sub}</p>
                </div>
              </div>
              <MiniSparkBars bars={k.bars} colorClass={k.sparkColor} />
            </div>
          );
          return k.to ? (
            <Link key={k.label} to={k.to} className="block">
              {body}
            </Link>
          ) : (
            <div key={k.label}>{body}</div>
          );
        })}
      </div>

      {/* Row 2: Progress KPI Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {progressCards.map((k) => {
          const Icon = k.icon;
          return (
            <Link key={k.label} to={k.to} className="card-interactive block p-5">
              <div className="flex items-start gap-3.5">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${k.iconStyle}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {k.label}
                  </p>
                  <p className="mt-0.5 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
                    {k.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{k.sub}</p>
                </div>
              </div>
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${k.barColor}`} style={{ width: `${k.pct}%` }} />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Row 3: Main Chart + Recent Activity Feed (Gentelella signature split) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card p-6 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {chartTab === 'monthly' ? 'Campus Activity & Recoveries' : 'Inventory by Category'}
              </h2>
              <div className="mt-1 flex items-baseline gap-2.5">
                <span className="font-mono text-2xl font-extrabold tabular-nums text-slate-900">
                  {totalReports}
                </span>
                <span className="text-xs font-semibold text-emerald-600">
                  {recoveryRate}% recovery rate
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {chartTab === 'monthly'
                  ? 'Report intake and verified custody handovers'
                  : 'Lost vs. found volume across item categories'}
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-[#f4f6f9] p-1">
              <button
                type="button"
                onClick={() => setChartTab('monthly')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  chartTab === 'monthly'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Monthly Trend
              </button>
              <button
                type="button"
                onClick={() => setChartTab('category')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  chartTab === 'category'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                By Category
              </button>
            </div>
          </div>

          <div className="mt-5 h-72 w-full">
            {chartTab === 'monthly' ? (
              stats.monthly_stats?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.monthly_stats}>
                    <defs>
                      <linearGradient id="areaEmerald" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="areaSky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.14} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Area type="monotone" dataKey="found" name="Found" stroke="#10b981" strokeWidth={2.5} fill="url(#areaEmerald)" />
                    <Area
                      type="monotone"
                      dataKey="lost"
                      name="Lost"
                      stroke="#0ea5e9"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      fill="url(#areaSky)"
                    />
                    <Area type="monotone" dataKey="recovered" name="Recovered" stroke="#6366f1" strokeWidth={2} fillOpacity={0} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-[#f4f6f9] text-xs font-medium text-slate-500">
                  Monthly activity trends will appear once reports are submitted.
                </div>
              )
            ) : stats.category_stats?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.category_stats} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    height={58}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(241, 245, 249, 0.7)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar dataKey="lost_count" name="Lost" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="found_count" name="Found" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-[#f4f6f9] text-xs font-medium text-slate-500">
                No category report data available yet.
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="card flex flex-col p-6 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <h2 className="text-sm font-bold text-slate-800">Recent Activity</h2>
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
              Live
            </span>
          </div>

          {auditLogs.length > 0 ? (
            <div className="mt-3 flex-1 space-y-3.5 overflow-y-auto">
              {auditLogs.slice(0, 6).map((log, idx) => {
                const actor = log.actor_email || 'System';
                const initials = actor.slice(0, 2).toUpperCase();
                return (
                  <div key={log.id} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                        ACTIVITY_COLORS[idx % ACTIVITY_COLORS.length]
                      }`}
                    >
                      {initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs text-slate-700">
                        <span className="font-semibold text-slate-900">{actor}</span>{' '}
                        <span className="font-mono text-[11px] text-emerald-700">
                          {log.action.toLowerCase().replace(/_/g, ' ')}
                        </span>
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                        {new Date(log.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col justify-center space-y-3 text-xs text-slate-500">
              <div className="rounded-xl bg-[#f4f6f9] p-3.5">
                <p className="font-semibold text-slate-800">Active Campus Inventory</p>
                <p className="mt-0.5 text-slate-500">
                  {stats.kpis.total_lost_items} lost &bull; {stats.kpis.total_found_items} found reports
                </p>
              </div>
              <div className="rounded-xl bg-[#f4f6f9] p-3.5">
                <p className="font-semibold text-slate-800">Verification Queue</p>
                <p className="mt-0.5 text-slate-500">
                  {stats.kpis.pending_claims} ownership claims awaiting review
                </p>
              </div>
              <div className="rounded-xl bg-[#f4f6f9] p-3.5">
                <p className="font-semibold text-slate-800">AI Match Engine</p>
                <p className="mt-0.5 text-slate-500">
                  {stats.kpis.ai_possible_matches} candidate pairs indexed
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 4: AI Calibration Studio */}
      {weights && evalMetrics && (
        <div className="card overflow-hidden p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-600/15">
                <Sliders className="h-5 w-5" />
              </div>
              <div>
                <p className="section-kicker">Model Calibration Studio</p>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                  AI Matching Weights &amp; Benchmark Evaluation
                </h2>
                <p className="text-xs text-slate-500">
                  Evaluated on {evalMetrics.total_pairs} labeled campus test pairs at{' '}
                  {evalMetrics.threshold_percent}% confidence threshold.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setWeights({ ...DEFAULT_WEIGHTS })}
                  className="btn-ghost text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
                </button>
              )}
              <button
                type="button"
                onClick={handleRecompute}
                disabled={recomputing}
                className="btn-secondary text-xs"
              >
                <RefreshCw className={`h-4 w-4 ${recomputing ? 'animate-spin' : ''}`} />
                {recomputing ? 'Recomputing...' : 'Recompute Active Matches'}
              </button>
            </div>
          </div>

          {weightMsg && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
              {weightMsg}
            </div>
          )}

          {/* Stacked Allocation Bar + Legend (matching Gentelella Storage card) */}
          <div className="mt-5 rounded-2xl border border-slate-200/80 bg-[#f4f6f9] p-4">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Live Weight Allocation</span>
              <span className="font-mono text-slate-500">
                {Math.round(weightSum * 100)}% of 100% allocated
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-white ring-1 ring-slate-200">
              {Object.entries(weights).map(([key, val]) => {
                const pct = Math.max(0, (Number(val) || 0) * 100);
                const meta = WEIGHT_META[key] || { color: 'bg-slate-400', label: key };
                return (
                  <div
                    key={key}
                    title={`${meta.label}: ${pct.toFixed(0)}%`}
                    className={`h-full transition-all duration-200 ${meta.color}`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-slate-600">
              {Object.entries(weights).map(([key, val]) => {
                const meta = WEIGHT_META[key] || { dot: 'bg-slate-400', label: key };
                return (
                  <span key={key} className="inline-flex items-center gap-1.5 font-medium">
                    <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                    {meta.label}:{' '}
                    <span className="font-mono font-bold text-slate-800">
                      {Math.round((Number(val) || 0) * 100)}%
                    </span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleSaveWeights} className="space-y-4 lg:col-span-7">
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.entries(weights).map(([key, val]) => {
                  const meta = WEIGHT_META[key] || { label: key, badge: 'text-slate-700 bg-slate-100' };
                  const numVal = Number(val) || 0;
                  return (
                    <div
                      key={key}
                      className="rounded-xl border border-slate-200/80 bg-[#f4f6f9]/70 p-3.5"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <label className="text-xs font-bold text-slate-800">{meta.label}</label>
                        <span className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold ${meta.badge}`}>
                          {Math.round(numVal * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          step="0.05"
                          min="0"
                          max="1"
                          disabled={!isAdmin}
                          aria-label={`${key} weight slider`}
                          className="range-slider flex-1"
                          value={numVal}
                          onChange={(e) => setWeights({ ...weights, [key]: e.target.value })}
                        />
                        <input
                          type="number"
                          step="0.05"
                          min="0"
                          max="1"
                          disabled={!isAdmin}
                          aria-label={`${key} weight`}
                          className="input-field !w-20 !py-1.5 text-center font-mono text-xs"
                          value={val}
                          onChange={(e) => setWeights({ ...weights, [key]: e.target.value })}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span
                  className={`inline-flex items-center rounded-lg px-3 py-1.5 font-mono text-xs font-semibold ${
                    weightSumValid
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                      : 'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20'
                  }`}
                >
                  Sum: {weightSum.toFixed(2)} {weightSumValid ? '(Valid)' : '(Must equal 1.00)'}
                </span>

                {isAdmin && (
                  <button
                    type="submit"
                    disabled={!weightSumValid}
                    className="btn-accent !py-2 text-xs"
                  >
                    Save Weights &amp; Re-Evaluate
                  </button>
                )}
              </div>
            </form>

            <div className="flex flex-col justify-between gap-4 lg:col-span-5">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Precision', val: evalMetrics.precision, tone: 'text-emerald-600' },
                  { label: 'Recall', val: evalMetrics.recall, tone: 'text-sky-600' },
                  { label: 'F1-Score', val: evalMetrics.f1_score, tone: 'text-indigo-600' },
                  { label: 'Accuracy', val: evalMetrics.accuracy, tone: 'text-slate-900' },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="flex flex-col justify-center rounded-2xl border border-slate-200/80 bg-[#f4f6f9]/80 p-4 text-center"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {m.label}
                    </span>
                    <p className={`mt-1.5 font-mono text-2xl font-extrabold tabular-nums ${m.tone}`}>
                      {(m.val * 100).toFixed(1)}%
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[#1b2430] p-4 text-white">
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                  Confusion Matrix Breakdown
                </p>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <p className="text-[10px] font-semibold text-emerald-300">TP</p>
                    <p className="mt-0.5 font-mono text-lg font-bold">{evalMetrics.tp}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <p className="text-[10px] font-semibold text-rose-300">FP</p>
                    <p className="mt-0.5 font-mono text-lg font-bold">{evalMetrics.fp}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <p className="text-[10px] font-semibold text-sky-300">TN</p>
                    <p className="mt-0.5 font-mono text-lg font-bold">{evalMetrics.tn}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <p className="text-[10px] font-semibold text-amber-300">FN</p>
                    <p className="mt-0.5 font-mono text-lg font-bold">{evalMetrics.fn}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Row 5: Category Taxonomy + Audit Logs Table */}
      {isAdmin && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card p-6 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Tag className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Item Categories</h2>
                  <p className="text-[11px] text-slate-500">{categories.length} active taxonomy groups</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleCreateCategory} className="mt-4 space-y-2.5">
              <input
                type="text"
                required
                minLength={2}
                placeholder="New category name (e.g., Lab Equipment)"
                className="input-field !py-2 text-xs"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Short description (optional)"
                  className="input-field !py-2 text-xs"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={savingCat}
                  className="btn-accent shrink-0 !py-2 !px-3 text-xs"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  {savingCat ? 'Adding...' : 'Add'}
                </button>
              </div>
            </form>

            <div className="mt-4 grid max-h-72 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-1">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-[#f4f6f9]/80 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{cat.name}</p>
                    <p className="truncate font-mono text-[10px] text-slate-400">#{cat.slug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card overflow-hidden lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <History className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Recent Security &amp; Moderation Audit Logs
                  </h2>
                  <p className="text-[11px] text-slate-500">Latest {auditLogs.length} immutable system events</p>
                </div>
              </div>
              <Link to="/admin/reports" className="btn-secondary !py-1.5 !px-3 text-xs">
                View All &rarr;
              </Link>
            </div>

            {auditLogs.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={History}
                  title="No audit events recorded yet"
                  description="Authentication, moderation, and configuration changes will appear here automatically."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#f4f6f9] text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Timestamp</th>
                      <th className="px-5 py-3">Actor</th>
                      <th className="px-5 py-3">Action</th>
                      <th className="px-5 py-3">Entity</th>
                      <th className="px-5 py-3">IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-5 py-3 font-mono text-slate-500">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-800">
                          {log.actor_email || 'System'}
                        </td>
                        <td className="px-5 py-3">
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-mono text-slate-600">
                          {log.entity_type} {log.entity_id ? `(${log.entity_id.slice(0, 8)})` : ''}
                        </td>
                        <td className="px-5 py-3 font-mono text-slate-400">
                          {log.ip_address || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
