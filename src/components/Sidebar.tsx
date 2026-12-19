import {
  AlertOctagon,
  BarChart3,
  CalendarCheck,
  CheckSquare,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useTeamFlow } from '../context/TeamFlowContext';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { state, currentUser, isDemoMode, signOut } = useTeamFlow();
  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const hasReviewTasks = state.tasks.some((t) => t.reviewer_id === currentUser.id);
  const awaitingReviewCount = state.tasks.filter(
    (t) => t.status === 'Submitted for Review'
  ).length;
  const openBlockersCount = state.blockers.filter(
    (b) => b.resolution_status !== 'Resolved'
  ).length;

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, visible: true },
    { to: '/my-tasks', label: 'My Tasks', icon: UserCheck, visible: true },
    { to: '/all-tasks', label: 'All Tasks', icon: ClipboardList, visible: true },
    { to: '/teams', label: 'Teams', icon: Users, visible: true },
    { to: '/roadmap', label: 'Roadmap', icon: MapIcon, visible: true },
    { to: '/daily-updates', label: 'Daily Updates', icon: CalendarCheck, visible: true },
    {
      to: '/reviews',
      label: 'Reviews',
      icon: CheckSquare,
      visible: isAdmin || hasReviewTasks,
      badge: awaitingReviewCount,
    },
    {
      to: '/blockers',
      label: 'Blockers',
      icon: AlertOctagon,
      visible: true,
      badge: openBlockersCount,
    },
    { to: '/documents', label: 'Documents', icon: FileText, visible: true },
    { to: '/reports', label: 'Reports', icon: BarChart3, visible: isAdmin },
    { to: '/settings', label: 'Settings', icon: Settings, visible: true },
  ];

  const content = (
    <div className="flex h-full w-60 flex-col border-r border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-[30px] w-[30px] items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
            TF
          </div>
          <span className="text-[15px] font-bold tracking-tight text-slate-900">
            TeamFlow
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {navItems
          .filter((item) => item.visible)
          .map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 ${isActive ? 'text-blue-600' : 'text-slate-400'}`}
                      />
                      {item.label}
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
      </nav>

      <div className="border-t border-slate-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {currentUser.avatar_initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900">
              {currentUser.full_name}
            </p>
            <p className="flex items-center gap-1 truncate text-xs text-slate-500">
              {isAdmin && <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />}
              {currentUser.specialization}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          {isDemoMode ? 'Switch Profile' : 'Sign Out'}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50">{content}</div>
        </div>
      )}
    </>
  );
}
