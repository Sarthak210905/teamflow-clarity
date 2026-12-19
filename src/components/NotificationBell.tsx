import { useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTeamFlow } from '../context/TeamFlowContext';

export function NotificationBell() {
  const { state, currentUser, actions } = useTeamFlow();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  if (!currentUser) return null;

  const myNotifs = state.notifications.filter((n) => n.user_id === currentUser.id);
  const unreadCount = myNotifs.filter((n) => !n.is_read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
            <span className="text-xs font-semibold text-slate-900">
              Notifications ({unreadCount} unread)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void actions.markAllNotifsRead()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline"
              >
                <Check className="h-3 w-3" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {myNotifs.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500">
                No notifications yet.
              </p>
            ) : (
              myNotifs.slice(0, 15).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    void actions.markNotifRead(n.id);
                    setOpen(false);
                    navigate(n.link_path || '/my-tasks');
                  }}
                  className={`block w-full px-4 py-3 text-left hover:bg-slate-50 ${
                    n.is_read ? 'opacity-60' : 'bg-blue-50/30'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {n.created_at.slice(0, 10)}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
