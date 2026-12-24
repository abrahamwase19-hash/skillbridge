import { CheckCircle2, ExternalLink, FileCheck2, MapPin, ShieldCheck, Upload, X, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { resolveImageUrl } from '../api/client';
import { claimsAPI, itemsAPI } from '../api/endpoints';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function OwnershipClaimPage() {
  const { foundItemId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { isStaff } = useAuth();

  const [foundItem, setFoundItem] = useState(null);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [proofDescription, setProofDescription] = useState('');
  const [serialOrId, setSerialOrId] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [handoverLocation, setHandoverLocation] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const loadClaims = () => {
    setLoading(true);
    claimsAPI
      .list({ mine: !isStaff })
      .then(({ data }) => setClaims(data || []))
      .catch(() => toast.error('Load failed', 'Could not load ownership claims.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (foundItemId) {
      itemsAPI
        .getFound(foundItemId)
        .then(({ data }) => setFoundItem(data))
        .catch(() => setError('Could not load found item summary.'));
    }
    loadClaims();
  }, [foundItemId, isStaff]);

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data: created } = await claimsAPI.create({
        found_item_id: foundItemId,
        lost_item_id: searchParams.get('lostId') || null,
        match_id: searchParams.get('matchId') || null,
        proof_description: proofDescription.trim(),
        serial_or_identifier: serialOrId.trim() || null,
      });
      if (proofFile) {
        await claimsAPI.uploadProof(created.id, proofFile);
      }
      toast.success('Claim submitted', 'Campus moderators have been notified to review your proof.');
      navigate('/claims');
      loadClaims();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit ownership claim.');
    } finally {
      setSubmitting(false);
    }
  };

  const executeReview = async () => {
    if (!reviewTarget) return;
    setReviewing(true);
    try {
      await claimsAPI.review(reviewTarget.claim.id, {
        decision: reviewTarget.decision,
        review_notes: reviewNotes.trim() || undefined,
        handover_location: handoverLocation.trim() || undefined,
      });
      toast.success(
        reviewTarget.decision === 'approved' ? 'Claim approved' : 'Claim rejected',
        `Ownership claim for "${reviewTarget.claim.found_item_name}" updated.`
      );
      setReviewTarget(null);
      setReviewNotes('');
      setHandoverLocation('');
      loadClaims();
    } catch (err) {
      toast.error('Review failed', err.response?.data?.detail || 'Could not process claim review.');
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker="Ownership Verification"
        title="Claims & Custody Review"
        description="Submit hidden proof of ownership or review pending campus verification requests."
        icon={ShieldCheck}
      />

      {foundItemId && (
        <form onSubmit={handleSubmitClaim} className="card space-y-5 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <p className="section-kicker">New Claim Submission</p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                Claiming: {foundItem?.item_name || 'Found Item'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Provide private details (contents, serial number, receipt, or unique marks) known only to the owner.
              </p>
            </div>
            {foundItem && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                  {foundItem.location_name}
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  Holding: {foundItem.holding_location}
                </span>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Proof of Ownership Description *
            </label>
            <textarea
              rows={4}
              required
              minLength={10}
              className="input-field"
              placeholder="Describe unique identifiers, contents inside the bag/device, lockscreen wallpaper, stickers, or purchase details..."
              value={proofDescription}
              onChange={(e) => setProofDescription(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Serial / Student ID / Model Number (Optional)
              </label>
              <input
                type="text"
                className="input-field"
                value={serialOrId}
                onChange={(e) => setSerialOrId(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Supporting Receipt / Photo Proof (Optional)
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 hover:bg-slate-100">
                <Upload className="h-4 w-4 shrink-0" />
                <span className="truncate">{proofFile ? proofFile.name : 'Upload proof image'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => navigate('/claims')} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Submitting Claim...' : 'Submit Ownership Claim'}
            </button>
          </div>
        </form>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {isStaff ? 'Campus Claim Verification Queue' : 'My Ownership Claims'}
          </h2>
          <span className="font-mono text-xs text-slate-500">{claims.length} total</span>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="card h-36 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : claims.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="No ownership claims found"
            description="When you claim a found item or review claims as campus staff, they will appear here."
          />
        ) : (
          <div className="space-y-4">
            {claims.map((c) => (
              <div key={c.id} className="card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-bold text-slate-900">{c.found_item_name}</h3>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Claimant: <span className="font-medium text-slate-700">{c.claimant_name}</span>{' '}
                      &bull; Holding: {c.found_item_holding} &bull;{' '}
                      <span className="font-mono">{new Date(c.created_at).toLocaleString()}</span>
                    </p>
                  </div>

                  {isStaff && (c.status === 'pending' || c.status === 'under_review') && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setReviewTarget({ claim: c, decision: 'approved' })}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewTarget({ claim: c, decision: 'rejected' })}
                        className="btn-danger !py-2 text-xs"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-sm text-slate-700">
                  <p>
                    <span className="font-semibold text-slate-900">Submitted Proof: </span>
                    {c.proof_description}
                  </p>
                  {c.serial_or_identifier && (
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">Identifier: </span>
                      <span className="font-mono">{c.serial_or_identifier}</span>
                    </p>
                  )}
                  {c.proof_attachment_url && (
                    <div className="pt-1">
                      <p className="mb-1.5 text-xs font-semibold text-slate-800">Supporting Proof Attachment:</p>
                      <a
                        href={resolveImageUrl(c.proof_attachment_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2 text-xs font-semibold text-emerald-700 hover:border-emerald-300"
                      >
                        <img
                          src={resolveImageUrl(c.proof_attachment_url)}
                          alt={`Proof attachment for ${c.found_item_name}`}
                          className="h-14 w-14 rounded-lg object-cover"
                        />
                        <span className="inline-flex items-center gap-1">
                          View full attachment <ExternalLink className="h-3.5 w-3.5" />
                        </span>
                      </a>
                    </div>
                  )}
                  {c.review_notes && (
                    <p className="border-t border-slate-200 pt-2.5 text-xs font-medium text-indigo-800">
                      Reviewer Note: {c.review_notes}
                    </p>
                  )}
                  {c.finder_contact_hint && (
                    <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-semibold text-emerald-800">
                      Approved Handover Contact: {c.finder_contact_hint} (Location:{' '}
                      {c.found_item_holding})
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {reviewTarget.decision === 'approved'
                    ? 'Approve Ownership Claim'
                    : 'Reject Ownership Claim'}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {reviewTarget.claim.found_item_name} &bull; {reviewTarget.claim.claimant_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {reviewTarget.decision === 'approved' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Handover Location
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g., Campus Security Desk Room 101"
                    value={handoverLocation}
                    onChange={(e) => setHandoverLocation(e.target.value)}
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Review Rationale / Notes
                </label>
                <textarea
                  rows={3}
                  className="input-field"
                  placeholder="Enter verification rationale..."
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                disabled={reviewing}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeReview}
                disabled={reviewing}
                className={reviewTarget.decision === 'approved' ? 'btn-primary' : 'btn-danger'}
              >
                {reviewing
                  ? 'Saving...'
                  : `Confirm ${reviewTarget.decision === 'approved' ? 'Approval' : 'Rejection'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
