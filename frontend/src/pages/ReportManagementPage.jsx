import { Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../api/endpoints';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ReportManagementPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [reports, setReports] = useState([]);
  const [itemType, setItemType] = useState('all');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modTarget, setModTarget] = useState(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadReports = () => {
    setLoading(true);
    adminAPI
      .reports({ item_type: itemType, status: statusFilter || undefined })
      .then(({ data }) => setReports(data || []))
      .catch(() => toast.error('Load error', 'Unable to fetch moderation reports.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReports();
  }, [itemType, statusFilter]);

  const handleModerate = async () => {
    if (!modTarget) return;
    setSaving(true);
    try {
      await adminAPI.moderateReport(modTarget.item.item_type, modTarget.item.id, {
        status: modTarget.status,
        moderation_note: note.trim() || undefined,
      });
      toast.success(
        'Report updated',
        `Set "${modTarget.item.item_name}" status to ${modTarget.status}.`
      );
      setModTarget(null);
      setNote('');
      loadReports();
    } catch (err) {
      toast.error('Moderation failed', err.response?.data?.detail || 'Could not update report.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker="Trust & Safety"
        title="Report Moderation & Management"
        description="Inspect submitted lost and found reports, approve or flag suspicious entries, and remove inappropriate content."
        icon={Shield}
      />

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <select
          className="input-field w-44"
          value={itemType}
          onChange={(e) => setItemType(e.target.value)}
          aria-label="Filter report type"
        >
          <option value="all">All Reports</option>
          <option value="lost">Lost Items</option>
          <option value="found">Found Items</option>
        </select>
        <select
          className="input-field w-44"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter report status"
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="matched">Matched</option>
          <option value="flagged">Flagged</option>
          <option value="recovered">Recovered</option>
          <option value="removed">Removed</option>
        </select>
        <span className="ml-auto font-mono text-xs text-slate-500">
          {reports.length} report{reports.length === 1 ? '' : 's'}
        </span>
      </div>

      {loading ? (
        <div className="card h-56 animate-pulse bg-slate-100" />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={Shield}
          title="No reports match the current filters"
          description="Adjust the item type or status filter to view other campus reports."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Report</th>
                  <th className="px-5 py-3.5">Type &amp; Status</th>
                  <th className="px-5 py-3.5">Location &amp; Date</th>
                  <th className="px-5 py-3.5">Reporter</th>
                  <th className="px-5 py-3.5 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((r) => (
                  <tr key={`${r.item_type}-${r.id}`} className="hover:bg-slate-50/60">
                    <td className="max-w-sm px-5 py-4">
                      <Link
                        to={`/items/${r.item_type}/${r.id}`}
                        className="font-bold text-slate-900 hover:text-indigo-600 hover:underline"
                      >
                        {r.item_name}
                      </Link>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{r.description}</p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={r.item_type} />
                        <StatusBadge status={r.status} />
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{r.location_name}</p>
                      <p className="font-mono text-slate-400">{r.item_date}</p>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-slate-700">
                      {r.reporter?.full_name || 'Unknown'}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {r.status !== 'open' && (
                          <button
                            type="button"
                            onClick={() =>
                              setModTarget({
                                item: r,
                                status: 'open',
                                title: 'Approve / Re-open Report',
                              })
                            }
                            className="btn-secondary !px-3 !py-1.5 text-xs"
                          >
                            Approve
                          </button>
                        )}
                        {r.status !== 'flagged' && (
                          <button
                            type="button"
                            onClick={() =>
                              setModTarget({
                                item: r,
                                status: 'flagged',
                                title: 'Flag Suspicious Report',
                              })
                            }
                            className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                          >
                            Flag
                          </button>
                        )}
                        {isAdmin && r.status !== 'removed' && (
                          <button
                            type="button"
                            onClick={() =>
                              setModTarget({
                                item: r,
                                status: 'removed',
                                title: 'Remove Inappropriate Report',
                                variant: 'danger',
                              })
                            }
                            className="btn-danger !px-3 !py-1.5 text-xs"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(modTarget)}
        title={modTarget?.title}
        message={`Set "${modTarget?.item?.item_name}" status to "${modTarget?.status}"?`}
        variant={modTarget?.variant || 'primary'}
        loading={saving}
        onConfirm={handleModerate}
        onCancel={() => {
          setModTarget(null);
          setNote('');
        }}
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Moderation Note (Optional)
          </label>
          <textarea
            rows={2}
            className="input-field text-xs"
            placeholder="Reason for moderation action (recorded in audit trail)..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
