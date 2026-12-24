import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Lock,
  MapPin,
  Package,
  Pencil,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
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
  const [selectedImgUrl, setSelectedImgUrl] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadItem = () => {
    if (type !== 'lost' && type !== 'found') {
      setError('Invalid report type.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const req = type === 'lost' ? itemsAPI.getLost(id) : itemsAPI.getFound(id);
    req
      .then(({ data }) => {
        setItem(data);
        setSelectedImgUrl(data.primary_image_url || data.images?.[0]?.image_url || null);
        document.title = `${data.item_name} — FindBack`;
      })
      .catch(() => setError('Item report could not be found.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadItem();
  }, [type, id]);

  const handleAddImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const isPrimary = !(item?.images?.length > 0);
      if (type === 'lost') await itemsAPI.uploadLostImage(id, file, isPrimary);
      else await itemsAPI.uploadFoundImage(id, file, isPrimary);
      toast.success('Photo uploaded', 'AI visual matching has been updated.');
      loadItem();
    } catch (err) {
      toast.error('Upload failed', err.response?.data?.detail || 'Could not upload image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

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
  const galleryImages = item.images?.length
    ? item.images
    : item.primary_image_url
      ? [{ id: 'primary', image_url: item.primary_image_url, is_primary: true }]
      : [];
  const activeRawUrl = selectedImgUrl || item.primary_image_url || galleryImages[0]?.image_url || null;
  const imgUrl = resolveImageUrl(activeRawUrl);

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
          <div className="flex min-h-[340px] flex-col justify-between bg-slate-100 md:col-span-5">
            <div className="flex flex-1 items-center justify-center">
              {imgUrl ? (
                <img
                  src={imgUrl}
                  alt={item.item_name}
                  className="h-full max-h-[420px] w-full object-cover"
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

            {(galleryImages.length > 1 || isOwner || isStaff) && (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/80 bg-white/80 p-3">
                {galleryImages.map((img, idx) => {
                  const thumbUrl = resolveImageUrl(img.image_url);
                  const isActive = activeRawUrl === img.image_url;
                  return (
                    <button
                      key={img.id || idx}
                      type="button"
                      onClick={() => setSelectedImgUrl(img.image_url)}
                      aria-label={`View image ${idx + 1}`}
                      className={`h-14 w-14 overflow-hidden rounded-lg border-2 transition ${
                        isActive ? 'border-indigo-600 ring-2 ring-indigo-500/20' : 'border-slate-200 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img src={thumbUrl} alt={`${item.item_name} ${idx + 1}`} className="h-full w-full object-cover" />
                    </button>
                  );
                })}

                {(isOwner || isStaff) && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-600">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImage ? 'Uploading...' : 'Add Photo'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingImage}
                      onChange={handleAddImage}
                      className="hidden"
                    />
                  </label>
                )}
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
                <>
                  <Link to={`/items/${type}/${item.id}/edit`} className="btn-secondary">
                    <Pencil className="h-4 w-4" /> Edit Report
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="btn-danger"
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </button>
                </>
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
