import { AlertCircle, CheckCircle2, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { matchesAPI } from '../api/endpoints';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEFAULT_WEIGHTS = {
  text: 0.25,
  image: 0.30,
  category: 0.15,
  color: 0.10,
  location: 0.10,
  date: 0.10,
};

export default function PossibleMatchesPage() {
  const { isStaff } = useAuth();
  const toast = useToast();
  const [matches, setMatches] = useState([]);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [loading, setLoading] = useState(true);
  const [showAllStaff, setShowAllStaff] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const loadMatches = () => {
    setLoading(true);
    Promise.all([
      matchesAPI.list({ mine: !showAllStaff }),
      matchesAPI.getWeights().catch(() => ({ data: DEFAULT_WEIGHTS })),
    ])
      .then(([mRes, wRes]) => {
        setMatches(mRes.data || []);
        if (wRes?.data) setWeights({ ...DEFAULT_WEIGHTS, ...wRes.data });
      })
      .catch(() => toast.error('Load failed', 'Could not load AI matches.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMatches();
  }, [showAllStaff]);

  const handleDismiss = async (matchId) => {
    try {
      await matchesAPI.updateStatus(matchId, 'dismissed');
      setMatches((prev) => prev.map((m) => (m.id === matchId ? { ...m, status: 'dismissed' } : m)));
      toast.info('Match dismissed', 'This candidate match has been marked as dismissed.');
    } catch (err) {
      toast.error('Action failed', err.response?.data?.detail || 'Could not update match status.');
    }
  };

  const pct = (key) => Math.round((Number(weights[key]) || 0) * 100);

  const scoreBars = (m) => [
    { label: `Text (${pct('text')}%)`, val: Math.round(m.text_score * 100), color: 'bg-indigo-600' },
    { label: `Image (${pct('image')}%)`, val: Math.round(m.image_score * 100), color: 'bg-sky-500' },
    { label: `Category (${pct('category')}%)`, val: Math.round(m.category_score * 100), color: 'bg-emerald-500' },
    { label: `Color (${pct('color')}%)`, val: Math.round(m.color_score * 100), color: 'bg-amber-500' },
    { label: `Location (${pct('location')}%)`, val: Math.round(m.location_score * 100), color: 'bg-violet-500' },
    { label: `Date (${pct('date')}%)`, val: Math.round(m.date_score * 100), color: 'bg-rose-500' },
  ];

  const matchBadgeStyle = (pctScore) => {
    if (pctScore >= 75) return 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20';
    if (pctScore >= 55) return 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20';
    return 'bg-slate-900 text-white';
  };

  const visibleMatches =
    statusFilter === 'all' ? matches : matches.filter((m) => m.status === statusFilter);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker="AI Triage"
        title="AI Possible Matches"
        description="Explainable multi-factor similarity scores comparing active lost and found reports."
        icon={Sparkles}
        actions={
          isStaff && (
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm">
              <input
                type="checkbox"
                checked={showAllStaff}
                onChange={(e) => setShowAllStaff(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Show All Campus Matches (Staff)
            </label>
          )
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {['all', 'pending', 'claimed', 'dismissed'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === tab
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-2 text-xs font-medium text-indigo-950">
          <AlertCircle className="h-4 w-4 shrink-0 text-indigo-600" />
          Advisory only—ownership always requires verified claim proof.
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card h-48 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : visibleMatches.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No AI matches in this view"
          description="Submit a lost or found report and our matching engine will continuously evaluate new candidates."
          action={
            <Link to="/report-lost" className="btn-primary">
              Report Lost Item
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {visibleMatches.map((m) => (
            <div key={m.id} className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-3 py-1 font-mono text-xs font-bold ${matchBadgeStyle(m.match_percentage)}`}>
                      {m.match_percentage}% Match
                    </span>
                    <StatusBadge status={m.status} />
                  </div>
                  <p className="mt-2.5 text-sm font-medium text-slate-700">{m.explanation?.summary}</p>
                  {m.explanation?.matching_attributes?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {m.explanation.matching_attributes.map((attr) => (
                        <span
                          key={attr}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/15"
                        >
                          <CheckCircle2 className="h-3 w-3" /> {attr}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {m.found_item && m.status !== 'dismissed' && (
                    <Link
                      to={`/claims/new/${m.found_item_id}?lostId=${m.lost_item_id}&matchId=${m.id}`}
                      className="btn-accent !py-2 text-xs"
                    >
                      <ShieldCheck className="h-4 w-4" /> Claim Found Item
                    </Link>
                  )}
                  {m.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleDismiss(m.id)}
                      className="btn-secondary !py-2 text-xs"
                    >
                      <XCircle className="h-4 w-4" /> Dismiss
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-rose-200/70 bg-rose-50/50 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                    Lost Report
                  </span>
                  <Link
                    to={`/items/lost/${m.lost_item_id}`}
                    className="mt-1 block text-sm font-bold text-slate-900 hover:text-indigo-600 hover:underline"
                  >
                    {m.lost_item?.item_name}
                  </Link>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{m.lost_item?.description}</p>
                  <p className="mt-2.5 font-mono text-[11px] font-medium text-slate-500">
                    {m.lost_item?.location_name} &bull; {m.lost_item?.item_date}
                  </p>
                </div>

                <div className="rounded-xl border border-teal-200/70 bg-teal-50/50 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                    Found Report
                  </span>
                  <Link
                    to={`/items/found/${m.found_item_id}`}
                    className="mt-1 block text-sm font-bold text-slate-900 hover:text-indigo-600 hover:underline"
                  >
                    {m.found_item?.item_name}
                  </Link>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {m.found_item?.description}
                  </p>
                  <p className="mt-2.5 font-mono text-[11px] font-medium text-slate-500">
                    {m.found_item?.location_name} &bull; {m.found_item?.item_date}
                  </p>
                </div>

                <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    6-Factor Score Breakdown
                  </span>
                  {scoreBars(m).map((bar) => (
                    <div key={bar.label} className="text-xs">
                      <div className="flex justify-between font-medium text-slate-700">
                        <span>{bar.label}</span>
                        <span className="font-mono font-semibold">{bar.val}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${bar.color}`}
                          style={{ width: `${bar.val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
