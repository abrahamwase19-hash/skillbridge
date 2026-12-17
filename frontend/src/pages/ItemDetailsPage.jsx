import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { resolveImageUrl } from '../api/client';
import { itemsAPI } from '../api/endpoints';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ItemDetailsPage() {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, isAuthenticated, isStaff } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    const req = type === 'lost' ? itemsAPI.getLost(id) : itemsAPI.getFound(id);
    req
      .then(({ data }) => {
        setItem(data);
        document.title = `${data.item_name} — FindBack`;
      })
      .catch(() => setError('Item report could not be found.'))
      .finally(() => setLoading(false));
  }, [type, id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      if (type === 'lost') await itemsAPI.deleteLost(id);
      else await itemsAPI.deleteFound(id);
      toast.success('Report deleted', 'The item report has been permanently removed.');
      navigate('/browse');
    } catch (err) {
      toast.error('Delete failed', err.response?.data?.detail || 'Could not delete report.');
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="card h-96 animate-pulse bg-slate-100" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          icon={Package}
          title={error || 'Item report not found'}
          description="This report may have been removed or the link is no longer valid."
          action={
            <Link to="/browse" className="btn-primary">
              Return to Catalog
            </Link>
          }
        />
      </div>
    );
  }

  const isOwner = user?.id === item.user_id;
  const imgUrl = resolveImageUrl(item.primary_image_url);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Link to="/browse" className="hover:text-slate-900">
            Browse Catalog
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span>{item.category?.name || 'Item'}</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="max-w-[200px] truncate font-semibold text-slate-800">
            {item.item_name}
          </span>
        </nav>

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="grid md:grid-cols-12">
          {/* Media Pane */}
          <div className="flex min-h-[340px] items-center justify-center bg-slate-100 md:col-span-5">
            {imgUrl ? (
              <img
                src={imgUrl}
                alt={item.item_name}
                className="h-full max-h-[460px] w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center p-8 text-center text-slate-400">
                <Package className="h-14 w-14 stroke-[1.4]" />
                <span className="mt-2 text-sm font-medium text-slate-500">No photograph uploaded</span>
                <span className="mt-1 text-xs text-slate-400">
                  Metadata &amp; text descriptors remain indexed for AI matching
                </span>
              </div>
            )}
          </div>

          {/* Details Pane */}
          <div className="flex flex-col p-6 sm:p-8 md:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={item.item_type} />
              <StatusBadge status={item.status} />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                {item.category?.name}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold text-slate-900">{item.item_name}</h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.description}</p>

            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-slate-100 pt-5 text-sm">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Color</dt>
                <dd className="mt-1 font-semibold text-slate-900">{item.color}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Brand</dt>
                <dd className="mt-1 font-semibold text-slate-900">{item.brand || 'Not specified'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Location</dt>
                <dd className="mt-1 flex items-center gap-1.5 font-semibold text-slate-900">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span>{item.location_name}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {type === 'lost' ? 'Date Lost' : 'Date Found'}
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-900">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span>{item.item_date}</span>
                </dd>
              </div>
              {type === 'found' && (
                <div className="col-span-2">
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Custody / Holding Desk
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">{item.holding_location}</dd>
                </div>
              )}
              <div className="col-span-2">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Reported By
                </dt>
                <dd className="mt-1 font-medium text-slate-700">
                  {item.reporter?.full_name}{' '}
                  <span className="text-slate-400">&bull; {item.reporter?.affiliation}</span>
                </dd>
              </div>
            </dl>

            {item.distinctive_features || item.sensitive_details ? (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-950">
                <span className="font-bold">Protected Verification Details: </span>
                {item.distinctive_features || item.sensitive_details}
              </div>
            ) : (
              <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs text-slate-600">
                <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                Sensitive verification identifiers are concealed to prevent fraudulent claims.
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-2.5 border-t border-slate-100 pt-5">
              {type === 'found' && !isOwner && item.status !== 'recovered' && (
                <Link
                  to={isAuthenticated ? `/claims/new/${item.id}` : '/login'}
                  className="btn-accent flex-1"
                >
                  <ShieldCheck className="h-4 w-4" /> Submit Ownership Claim
                </Link>
              )}
              {isAuthenticated && (
                <Link to="/matches" className="btn-secondary">
                  <Sparkles className="h-4 w-4 text-indigo-600" /> View AI Matches
                </Link>
              )}
              {(isOwner || isStaff) && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="btn-danger"
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Item Report"
        message="Are you sure you want to permanently delete this report and its associated images? This action cannot be undone."
        confirmLabel="Delete Report"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
