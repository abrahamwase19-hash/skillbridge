import { ShieldCheck, User } from 'lucide-react';
import { useState } from 'react';
import { authAPI, usersAPI } from '../api/endpoints';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function UserProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    affiliation: user?.affiliation || 'Student',
    student_staff_id: user?.student_staff_id || '',
    contact_preference: user?.contact_preference || 'in_app',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await usersAPI.updateProfile({
        ...profile,
        full_name: profile.full_name.trim(),
        phone: profile.phone.trim() || null,
        student_staff_id: profile.student_staff_id.trim() || null,
      });
      setUser(data);
      toast.success('Profile saved', 'Your personal details have been updated.');
    } catch (err) {
      toast.error('Save failed', err.response?.data?.detail || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (passwords.new_password !== passwords.confirm_password) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setSavingPw(true);
    try {
      const { data } = await authAPI.changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      toast.success('Password updated', data.message);
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPwError(err.response?.data?.detail || 'Could not update password.');
    } finally {
      setSavingPw(false);
    }
  };

  const initials = (user?.full_name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker="Account Settings"
        title="Profile & Security"
        description="Manage your campus identity, notification preferences, and password credentials."
        icon={User}
      />

      {/* Identity Summary Card */}
      <div className="card relative overflow-hidden p-6">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500" />
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-800 font-display text-lg font-extrabold text-white shadow-md">
              {initials}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{user?.full_name}</h2>
              <p className="text-sm text-slate-500">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-600/15">
              {user?.role?.name}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/15">
              <ShieldCheck className="h-3.5 w-3.5" /> Active Account
            </span>
          </div>
        </div>
      </div>

      {/* Personal Details */}
      <form onSubmit={handleSaveProfile} className="card space-y-5 p-6">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">Personal Details</h2>
          <p className="text-xs text-slate-500">Used for claim verification and handover notices.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Full Name</label>
            <input
              type="text"
              required
              className="input-field"
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Phone</label>
            <input
              type="text"
              className="input-field"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Affiliation</label>
            <input
              type="text"
              className="input-field"
              value={profile.affiliation}
              onChange={(e) => setProfile({ ...profile, affiliation: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Student / Staff ID
            </label>
            <input
              type="text"
              className="input-field"
              value={profile.student_staff_id}
              onChange={(e) => setProfile({ ...profile, student_staff_id: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Contact Preference
            </label>
            <select
              className="input-field"
              value={profile.contact_preference}
              onChange={(e) => setProfile({ ...profile, contact_preference: e.target.value })}
            >
              <option value="in_app">In-App Alerts</option>
              <option value="email">Campus Email</option>
              <option value="phone">Phone</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Password Update */}
      <form onSubmit={handleChangePassword} className="card space-y-5 p-6">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">Change Password</h2>
          <p className="text-xs text-slate-500">Use at least 8 characters with letters and numbers.</p>
        </div>

        {pwError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
            {pwError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Current Password
            </label>
            <input
              type="password"
              required
              className="input-field"
              value={passwords.current_password}
              onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              className="input-field"
              value={passwords.new_password}
              onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              className="input-field"
              value={passwords.confirm_password}
              onChange={(e) => setPasswords({ ...passwords, confirm_password: e.target.value })}
            />
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button type="submit" disabled={savingPw} className="btn-secondary">
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
