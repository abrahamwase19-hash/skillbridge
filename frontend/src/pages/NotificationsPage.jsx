import { Bell, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';

export default function NotificationsPage() {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const toast = useToast();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const visible = unreadOnly ? notifications.filter((n) => !n.is_read) : notifications;

  const handleMarkAll = async () => {
    try {
      await markAllRead();
      toast.success('Inbox cleared', 'All notifications marked as read.');
    } catch {
      toast.error('Action failed', 'Could not mark notifications as read.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        kicker="Live Inbox"
        title="Notifications"
        description={`${unreadCount} unread alert${unreadCount === 1 ? '' : 's'} (real-time WebSocket stream active)`}
        icon={Bell}
        actions={
          <>
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setUnreadOnly(false)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  !unreadOnly ? 'bg-[#1b2430] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setUnreadOnly(true)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  unreadOnly ? 'bg-[#1b2430] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="btn-accent !py-2 text-xs"
              >
                <CheckCheck className="h-4 w-4" /> Mark all read
              </button>
            )}
          </>
        }
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="No notifications match the selected filter."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markRead(n.id)}
              className={`card-interactive cursor-pointer p-4 ${
                n.is_read ? 'bg-white' : 'border-indigo-300 bg-indigo-50/45 ring-1 ring-indigo-500/10'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                      n.is_read ? 'bg-slate-200' : 'bg-indigo-600'
                    }`}
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{n.title}</p>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-600">
                        {n.type.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                    <p className="mt-1.5 font-mono text-[11px] text-slate-400">
                      {new Date(n.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
