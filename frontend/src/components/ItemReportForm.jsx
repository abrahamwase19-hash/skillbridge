import { MapPin, Shield, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { categoriesAPI, itemsAPI } from '../api/endpoints';
import { useToast } from '../context/ToastContext';

const CAMPUS_PRESETS = [
  { label: 'University Library', lat: 37.4275, lon: -122.1697 },
  { label: 'Engineering Building', lat: 37.4285, lon: -122.172 },
  { label: 'Student Union Cafeteria', lat: 37.425, lon: -122.17 },
  { label: 'Science Lecture Hall', lat: 37.429, lon: -122.171 },
  { label: 'North Parking Lot', lat: 37.432, lon: -122.168 },
  { label: 'Campus Recreation Center', lat: 37.431, lon: -122.16 },
];

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export default function ItemReportForm({ mode }) {
  const isLost = mode === 'lost';
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [form, setForm] = useState({
    category_id: '',
    item_name: '',
    description: '',
    color: '',
    brand: '',
    location_name: '',
    latitude: '',
    longitude: '',
    item_date: new Date().toISOString().slice(0, 10),
    contact_preference: 'in_app',
    distinctive_features: '',
    holding_location: 'Campus Security Desk',
    sensitive_details: '',
    additional_info: '',
  });

  useEffect(() => {
    categoriesAPI
      .list()
      .then(({ data }) => {
        setCategories(data || []);
        if (data?.length > 0) {
          setForm((f) => ({ ...f, category_id: String(data[0].id) }));
        }
      })
      .catch(() => setError('Unable to load item categories.'));
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_MIME.includes(file.type)) {
      setError('Only JPEG, PNG, or WEBP images are supported.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('Image size must be 5 MB or smaller.');
      return;
    }
    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setPreviewUrl('');
  };

  const applyPreset = (preset) => {
    setForm((f) => ({
      ...f,
      location_name: preset.label,
      latitude: String(preset.lat),
      longitude: String(preset.lon),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const common = {
        category_id: Number(form.category_id),
        item_name: form.item_name.trim(),
        description: form.description.trim(),
        color: form.color.trim(),
        brand: form.brand.trim() || null,
        location_name: form.location_name.trim(),
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
      };

      let created;
      if (isLost) {
        const res = await itemsAPI.createLost({
          ...common,
          date_lost: form.item_date,
          contact_preference: form.contact_preference,
          distinctive_features: form.distinctive_features.trim() || null,
        });
        created = res.data;
        if (imageFile) {
          await itemsAPI.uploadLostImage(created.id, imageFile, true);
        }
      } else {
        const res = await itemsAPI.createFound({
          ...common,
          date_found: form.item_date,
          holding_location: form.holding_location.trim(),
          sensitive_details: form.sensitive_details.trim() || null,
          additional_info: form.additional_info.trim() || null,
        });
        created = res.data;
        if (imageFile) {
          await itemsAPI.uploadFoundImage(created.id, imageFile, true);
        }
      }

      toast.success(
        isLost ? 'Lost item reported' : 'Found item reported',
        'AI matching has indexed your report.'
      );
      navigate(`/items/${mode}/${created.id}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit report. Please verify your inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card space-y-8 p-6 sm:p-8">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Section 1: Item Identity */}
      <section className="space-y-4">
        <div className="border-b border-slate-100 pb-2">
          <p className="section-kicker">Step 1</p>
          <h2 className="text-base font-bold text-slate-900">Item Identity &amp; Description</h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              {isLost ? 'Lost Item Name *' : 'Found Item Name *'}
            </label>
            <input
              type="text"
              required
              className="input-field"
              placeholder={isLost ? 'e.g., Black backpack' : 'e.g., Black school bag'}
              value={form.item_name}
              onChange={(e) => setForm({ ...form, item_name: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Category *</label>
            <select
              required
              className="input-field"
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Primary Color *</label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="e.g., Black, Navy Blue, Silver"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Brand / Make (Optional)
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g., Apple, JanSport, Samsung"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Detailed Description *
          </label>
          <textarea
            rows={3}
            required
            className="input-field"
            placeholder="Describe material, size, visible wear, or contents to help AI match accurately..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
      </section>

      {/* Section 2: Location & Date */}
      <section className="space-y-4">
        <div className="border-b border-slate-100 pb-2">
          <p className="section-kicker">Step 2</p>
          <h2 className="text-base font-bold text-slate-900">Campus Location &amp; Timeline</h2>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <MapPin className="h-4 w-4 text-indigo-600" />
              Campus Zone Presets
            </span>
            {form.latitude && form.longitude && (
              <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-slate-500 ring-1 ring-slate-200">
                {Number(form.latitude).toFixed(4)}, {Number(form.longitude).toFixed(4)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CAMPUS_PRESETS.map((p) => {
              const active = form.location_name === p.label;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {isLost ? 'Last Known Location *' : 'Found Location *'}
              </label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="e.g., University Library 2nd Floor"
                value={form.location_name}
                onChange={(e) => setForm({ ...form, location_name: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {isLost ? 'Date Lost *' : 'Date Found *'}
              </label>
              <input
                type="date"
                required
                className="input-field"
                value={form.item_date}
                onChange={(e) => setForm({ ...form, item_date: e.target.value })}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Verification & Custody */}
      <section className="space-y-4">
        <div className="border-b border-slate-100 pb-2">
          <p className="section-kicker">Step 3</p>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Shield className="h-4 w-4 text-indigo-600" />
            Verification &amp; Custody Details
          </h2>
        </div>

        {isLost ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Private Distinctive Features (Verification Only)
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Serial number, engraved initials, hidden marks"
                value={form.distinctive_features}
                onChange={(e) => setForm({ ...form, distinctive_features: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Contact Preference
              </label>
              <select
                className="input-field"
                value={form.contact_preference}
                onChange={(e) => setForm({ ...form, contact_preference: e.target.value })}
              >
                <option value="in_app">In-App Notifications</option>
                <option value="email">University Email</option>
                <option value="phone">Phone</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Current Holding Location *
              </label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="e.g., Campus Security Desk, With Finder"
                value={form.holding_location}
                onChange={(e) => setForm({ ...form, holding_location: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Sensitive Details (Hidden from Public)
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Private ID numbers or hidden marks for claim verification"
                value={form.sensitive_details}
                onChange={(e) => setForm({ ...form, sensitive_details: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Additional Handover Notes
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Desk operating hours or handover instructions"
                value={form.additional_info}
                onChange={(e) => setForm({ ...form, additional_info: e.target.value })}
              />
            </div>
          </div>
        )}
      </section>

      {/* Section 4: Photo Evidence */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-semibold text-slate-700">
            Item Photograph (Improves AI Visual Matching)
          </label>
          {previewUrl && (
            <button
              type="button"
              onClick={clearImage}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
            >
              <X className="h-3.5 w-3.5" /> Remove photo
            </button>
          )}
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-7 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
          {previewUrl ? (
            <div className="space-y-2">
              <img src={previewUrl} alt="Upload preview" className="mx-auto h-44 rounded-xl object-contain" />
              <p className="text-xs font-medium text-slate-500">{imageFile?.name}</p>
            </div>
          ) : (
            <>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200">
                <Upload className="h-5 w-5" />
              </div>
              <span className="mt-3 text-sm font-semibold text-slate-700">
                Click to upload item image
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                JPEG, PNG, or WEBP up to 5 MB
              </span>
            </>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </section>

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
        <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
          Cancel
        </button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting
            ? 'Submitting & Running AI Match...'
            : isLost
              ? 'Submit Lost Item Report'
              : 'Submit Found Item Report'}
        </button>
      </div>
    </form>
  );
}
