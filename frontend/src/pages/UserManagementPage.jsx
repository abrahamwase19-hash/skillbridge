import { Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usersAPI } from '../api/endpoints';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { useToast } from '../context/ToastContext';

export default function UserManagementPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirmAction, setConfirmAction] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadUsers = () => {
    setLoading(true);
    usersAPI
      .listUsers({ search: search || undefined, role: roleFilter || undefined })
      .then(({ data }) => setUsers(data || []))
      .catch(() => toast.error('Load error', 'Unable to fetch campus user directory.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, [search, roleFilter]);

  const executeUpdate = async () => {
    if (!confirmAction) return;
    setSaving(true);
    try {
      await usersAPI.adminUpdateUser(confirmAction.user.id, confirmAction.payload);
      toast.success('Account updated', `Updated settings for ${confirmAction.user.full_name}.`);
      setConfirmAction(null);
      loadUsers();
    } catch (err) {
      toast.error('Update failed', err.response?.data?.detail || 'Could not update user account.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker="Access Control"
        title="User Management"
        description="Manage campus user roles, verification status, and account access."
        icon={Users}
      />

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by full name or email..."
            className="input-field !pl-9"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <select
          className="input-field w-48"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter by role"
        >
          <option value="">All Roles</option>
          <option value="user">Regular User</option>
          <option value="moderator">Moderator</option>
          <option value="admin">Administrator</option>
        </select>
      </div>

      {loading ? (
        <div className="card h-56 animate-pulse bg-slate-100" />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching users"
          description="Try clearing the search query or selecting a different role filter."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Affiliation</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const initials = (u.full_name || 'U')
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p) => p[0].toUpperCase())
                    .join('');
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
                            {initials}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-900">{u.full_name}</p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-slate-600">
                        {u.affiliation}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          aria-label={`Role for ${u.full_name}`}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                          value={u.role?.name}
                          onChange={(e) =>
                            setConfirmAction({
                              user: u,
                              title: 'Change User Role',
                              message: `Change ${u.full_name}'s role to "${e.target.value}"?`,
                              payload: { role_name: e.target.value },
                            })
                          }
                        >
                          <option value="user">user</option>
                          <option value="moderator">moderator</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${
                            u.is_active
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                              : 'bg-rose-50 text-rose-700 ring-rose-600/20'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              u.is_active ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          {u.is_active ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              user: u,
                              title: u.is_active ? 'Suspend User Account' : 'Reactivate User Account',
                              message: `Are you sure you want to ${
                                u.is_active ? 'suspend' : 'reactivate'
                              } ${u.email}?`,
                              variant: u.is_active ? 'danger' : 'primary',
                              payload: { is_active: !u.is_active },
                            })
                          }
                          className={
                            u.is_active
                              ? 'text-xs font-semibold text-rose-600 hover:underline'
                              : 'text-xs font-semibold text-emerald-600 hover:underline'
                          }
                        >
                          {u.is_active ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title}
        message={confirmAction?.message}
        variant={confirmAction?.variant || 'primary'}
        loading={saving}
        onConfirm={executeUpdate}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
