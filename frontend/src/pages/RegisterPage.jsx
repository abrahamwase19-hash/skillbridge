import { CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
    phone: '',
    affiliation: 'Student',
    student_staff_id: '',
    contact_preference: 'in_app',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = 'Create Account — FindBack';
  }, []);

  const pwChecks = {
    length: form.password.length >= 8,
    letter: /[A-Za-z]/.test(form.password),
    number: /\d/.test(form.password),
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!pwChecks.length || !pwChecks.letter || !pwChecks.number) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || null,
        affiliation: form.affiliation,
        student_staff_id: form.student_staff_id.trim() || null,
        contact_preference: form.contact_preference,
      });
      toast.success('Account created', 'Your FindBack campus account is ready.');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card grid overflow-hidden lg:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="hidden flex-col justify-between bg-[#1b2430] p-8 text-white lg:col-span-5 lg:flex">
          <div>
            <BrandLogo dark showSubtitle />
            <h2 className="mt-8 text-2xl font-extrabold leading-snug text-white">
              Join the Campus Recovery Network
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Create your account to file lost or found reports, receive real-time AI match alerts,
              and verify ownership through campus staff.
            </p>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-6 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>6-factor AI matching across text, images, and location</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Hidden proof verification &amp; protected contact info</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          <div className="mb-6 lg:hidden">
            <BrandLogo showSubtitle />
          </div>
          <div className="border-b border-slate-100 pb-5">
            <p className="section-kicker">Campus Onboarding</p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              Create your FindBack account
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Register as a student, faculty/staff member, or campus visitor.
            </p>
          </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="reg-name" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Full Name *
            </label>
            <input
              id="reg-name"
              type="text"
              required
              placeholder="e.g., Jordan Taylor"
              className="input-field"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                placeholder="name@university.edu"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label
                htmlFor="reg-affiliation"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Campus Affiliation
              </label>
              <select
                id="reg-affiliation"
                className="input-field"
                value={form.affiliation}
                onChange={(e) => setForm({ ...form, affiliation: e.target.value })}
              >
                <option value="Student">Student</option>
                <option value="Faculty / Staff">Faculty / Staff</option>
                <option value="Visitor">Visitor</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Phone (Optional)
              </label>
              <input
                id="reg-phone"
                type="text"
                placeholder="+1 (555) 010-2000"
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="reg-id" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Student / Staff ID
              </label>
              <input
                id="reg-id"
                type="text"
                placeholder="Optional ID"
                className="input-field"
                value={form.student_staff_id}
                onChange={(e) => setForm({ ...form, student_staff_id: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="reg-pref" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Alert Preference
              </label>
              <select
                id="reg-pref"
                className="input-field"
                value={form.contact_preference}
                onChange={(e) => setForm({ ...form, contact_preference: e.target.value })}
              >
                <option value="in_app">In-App Alerts</option>
                <option value="email">Campus Email</option>
                <option value="phone">Phone</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-pw" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Password *
              </label>
              <div className="relative">
                <input
                  id="reg-pw"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  className="input-field pr-10"
                  placeholder="Minimum 8 characters"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-2.5 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label
                htmlFor="reg-pw-confirm"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Confirm Password *
              </label>
              <input
                id="reg-pw-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                className="input-field"
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 rounded-xl bg-slate-50 px-4 py-2.5 text-xs">
            {[
              { ok: pwChecks.length, label: '8+ characters' },
              { ok: pwChecks.letter, label: 'Contains letter' },
              { ok: pwChecks.number, label: 'Contains number' },
            ].map((rule) => (
              <span
                key={rule.label}
                className={`inline-flex items-center gap-1.5 font-medium ${
                  rule.ok ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                <CheckCircle2 className={`h-3.5 w-3.5 ${rule.ok ? 'text-emerald-600' : 'text-slate-300'}`} />
                {rule.label}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" />
            <span>Your contact details remain protected and are only shared upon approved claim handover.</span>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
