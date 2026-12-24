import { ChevronDown, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../api/endpoints';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const SHOW_DEMO_ACCOUNTS =
  import.meta.env.VITE_ENABLE_DEMO_ACCOUNTS === 'true' ||
  (import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEMO_ACCOUNTS !== 'false');

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [showDemo, setShowDemo] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStatus, setResetStatus] = useState('');
  const [resetError, setResetError] = useState('');

  useEffect(() => {
    document.title = 'Sign In — FindBack';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login({ email: email.trim(), password });
      toast.success('Signed in', `Welcome back, ${user.full_name}.`);
      if (user.role?.name === 'admin' || user.role?.name === 'moderator') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setResetStatus('');
    setResetError('');
    try {
      const { data } = await authAPI.requestPasswordReset(resetEmail.trim());
      setResetStatus(data.message);
      toast.info('Reset requested', data.message);
    } catch (err) {
      setResetError(err.response?.data?.detail || 'Failed to request password reset.');
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setResetStatus('');
    setResetError('');
    try {
      const { data } = await authAPI.confirmPasswordReset({
        token: resetToken.trim(),
        new_password: newPassword,
      });
      setResetStatus(data.message);
      toast.success('Password reset', data.message);
      setResetToken('');
      setNewPassword('');
    } catch (err) {
      setResetError(err.response?.data?.detail || 'Failed to reset password.');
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
              Verified Campus Recovery Portal
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Sign in to manage lost and found reports, inspect AI similarity scores, and coordinate
              verified ownership handovers.
            </p>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-6 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Role-based access control &amp; audit logging</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Private verification fields masked from public view</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          <div className="mb-6 lg:hidden">
            <BrandLogo showSubtitle />
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900">Sign in to your account</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your campus credentials to access your FindBack workspace.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="name@findback.edu"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="text-sm font-semibold text-slate-700">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowReset((v) => !v)}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  {showReset ? 'Hide password reset' : 'Forgot password?'}
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  className="input-field pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

            <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {showReset && (
            <div className="mt-6 space-y-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">Password Recovery</h2>
              </div>
              {resetStatus && (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                  {resetStatus}
                </p>
              )}
              {resetError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {resetError}
                </p>
              )}
              <form onSubmit={handleRequestReset} className="flex gap-2">
                <input
                  type="email"
                  required
                  placeholder="Account email"
                  className="input-field !py-2 text-xs"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                />
                <button type="submit" className="btn-secondary shrink-0 !py-2 text-xs">
                  Send Token
                </button>
              </form>
              <form onSubmit={handleConfirmReset} className="space-y-2">
                <input
                  type="text"
                  required
                  placeholder="Reset token"
                  className="input-field !py-2 font-mono text-xs"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="New password (min 8 chars)"
                  className="input-field !py-2 text-xs"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <button type="submit" className="btn-accent w-full !py-2 text-xs">
                  Confirm New Password
                </button>
              </form>
            </div>
          )}

          {SHOW_DEMO_ACCOUNTS && (
            <div className="mt-6 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-3.5">
              <button
                type="button"
                onClick={() => setShowDemo((v) => !v)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Sandbox Demo Credentials
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform ${
                    showDemo ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {showDemo && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200/80 pt-3">
                  <button
                    type="button"
                    onClick={() => fillDemo('aisha@findback.edu', 'Student123!')}
                    className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    Student Account
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemo('moderator@findback.edu', 'Mod1234!')}
                    className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    Moderator Account
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemo('admin@findback.edu', 'Admin1234!')}
                    className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    Admin Account
                  </button>
                </div>
              )}
            </div>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            New to FindBack?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
