import {
  Activity,
  CheckCircle2,
  Download,
  FileWarning,
  RefreshCw,
  Shield,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminAPI, matchesAPI } from '../api/endpoints';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AdminDashboardPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [weights, setWeights] = useState(null);
  const [evalMetrics, setEvalMetrics] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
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
        const logsRes = await adminAPI.auditLogs(20);
        setAuditLogs(logsRes.data || []);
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

  if (loading || !stats) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="card h-24 animate-pulse bg-slate-100" />
        <div className="card h-80 animate-pulse bg-slate-100" />
      </div>
    );
  }

  const kpis = [
    { label: 'Total Users', value: stats.kpis.total_users, icon: Users, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Lost Items', value: stats.kpis.total_lost_items, icon: FileWarning, color: 'text-rose-600 bg-rose-50' },
    { label: 'Found Items', value: stats.kpis.total_found_items, icon: Activity, color: 'text-teal-600 bg-teal-50' },
    { label: 'Recoveries', value: stats.kpis.successful_recoveries, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Pending Claims', value: stats.kpis.pending_claims, icon: ShieldAlert, color: 'text-amber-600 bg-amber-50' },
    { label: 'AI Matches', value: stats.kpis.ai_possible_matches, icon: Sparkles, color: 'text-violet-600 bg-violet-50' },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker={isAdmin ? 'Executive Operations' : 'Moderation Operations'}
        title={isAdmin ? 'Admin Analytics & System Control' : 'Moderator Operations Dashboard'}
        description="Monitor campus recovery metrics, verify ownership claims, moderate reports, and calibrate AI matching weights."
        icon={Shield}
        actions={
          <>
            <Link to="/admin/reports" className="btn-secondary text-xs">
              Report Moderation
            </Link>
            <Link to="/claims" className="btn-secondary text-xs">
              Claim Queue
            </Link>
            {isAdmin && (
              <>
                <Link to="/admin/users" className="btn-secondary text-xs">
                  User Management
                </Link>
                <button type="button" onClick={handleExportCsv} className="btn-primary text-xs">
                  <Download className="h-4 w-4" /> Export CSV
                </button>
              </>
            )}
          </>
        }
      />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {k.label}
                </span>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${k.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
                {k.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Inventory by Category</h2>
              <p className="text-xs text-slate-500">Lost vs. found volume across taxonomy</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.category_stats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={58}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px -5px rgba(15,23,42,0.1)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="lost_count" name="Lost" fill="#e11d48" radius={[6, 6, 0, 0]} />
                <Bar dataKey="found_count" name="Found" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Activity &amp; Recoveries</h2>
              <p className="text-xs text-slate-500">Report intake and successful custody handovers</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.monthly_stats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px -5px rgba(15,23,42,0.1)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="lost" name="Lost" stroke="#e11d48" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="found" name="Found" stroke="#0d9488" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="recovered" name="Recovered" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AI Weight Tuning & Benchmark Metrics */}
      {weights && evalMetrics && (
        <div className="card p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <p className="section-kicker">Model Calibration</p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                AI Matching Weights &amp; Benchmark Evaluation
              </h2>
              <p className="text-xs text-slate-500">
                Evaluated on labeled campus test pairs at 45% confidence threshold.
              </p>
            </div>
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

          {weightMsg && (
            <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-800">
              {weightMsg}
            </div>
          )}

          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <form onSubmit={handleSaveWeights} className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Object.entries(weights).map(([key, val]) => (
                  <div key={key}>
                    <label className="mb-1 block text-xs font-semibold capitalize text-slate-600">
                      {key}
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      max="1"
                      disabled={!isAdmin}
                      className="input-field !py-2 font-mono text-xs"
                      value={val}
                      onChange={(e) => setWeights({ ...weights, [key]: e.target.value })}
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span
                  className={`inline-flex items-center rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${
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
                    className="btn-primary !py-2 text-xs"
                  >
                    Save Weights &amp; Re-Evaluate
                  </button>
                )}
              </div>
            </form>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Precision', val: evalMetrics.precision, tone: 'text-indigo-600' },
                { label: 'Recall', val: evalMetrics.recall, tone: 'text-indigo-600' },
                { label: 'F1-Score', val: evalMetrics.f1_score, tone: 'text-emerald-600' },
                { label: 'Accuracy', val: evalMetrics.accuracy, tone: 'text-slate-900' },
              ].map((m) => (
                <div
                  key={m.label}
                  className="flex flex-col justify-center rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-center"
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
          </div>
        </div>
      )}

      {/* Audit Logs (Admin Only) */}
      {isAdmin && auditLogs.length > 0 && (
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">
              Recent Security &amp; Moderation Audit Logs
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="px-6 py-3">Actor</th>
                  <th className="px-6 py-3">Action</th>
                  <th className="px-6 py-3">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="whitespace-nowrap px-6 py-3 font-mono text-slate-500">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-3 font-medium text-slate-800">
                      {log.actor_email || 'System'}
                    </td>
                    <td className="px-6 py-3">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono font-semibold text-indigo-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-3 font-mono text-slate-600">
                      {log.entity_type} {log.entity_id ? `(${log.entity_id.slice(0, 8)}...)` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
