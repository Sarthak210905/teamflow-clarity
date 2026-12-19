import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ClipboardList, Compass, Search, Users, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTeamFlow } from '../context/TeamFlowContext';
import { StatusBadge } from './StatusBadge';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectTask: (taskId: string) => void;
}

const PAGES = [
  { label: 'Overview', path: '/' },
  { label: 'My Tasks', path: '/my-tasks' },
  { label: 'All Tasks', path: '/all-tasks' },
  { label: 'Teams', path: '/teams' },
  { label: '12-Month Roadmap', path: '/roadmap' },
  { label: 'Daily Updates', path: '/daily-updates' },
  { label: 'Reviews', path: '/reviews' },
  { label: 'Blockers', path: '/blockers' },
  { label: 'Documents & Corpus', path: '/documents' },
  { label: 'Reports & CSV', path: '/reports' },
  { label: 'Settings', path: '/settings' },
];

export function CommandPalette({ open, onClose, onSelectTask }: CommandPaletteProps) {
  const { state } = useTeamFlow();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedPages = PAGES.filter((p) =>
      p.label.toLowerCase().includes(q)
    ).slice(0, 5);
    const matchedTasks = state.tasks
      .filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.deliverable.toLowerCase().includes(q)
      )
      .slice(0, 6);
    const matchedMembers = state.profiles
      .filter(
        (p) =>
          !q ||
          p.full_name.toLowerCase().includes(q) ||
          p.specialization.toLowerCase().includes(q)
      )
      .slice(0, 4);
    return { matchedPages, matchedTasks, matchedMembers };
  }, [query, state.tasks, state.profiles]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 pt-20 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page, task, or team member..."
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto p-2">
          {results.matchedPages.length > 0 && (
            <div className="py-1.5">
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Pages
              </p>
              {results.matchedPages.map((p) => (
                <button
                  key={p.path}
                  type="button"
                  onClick={() => {
                    navigate(p.path);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <Compass className="h-3.5 w-3.5 text-slate-400" />
                    {p.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                </button>
              ))}
            </div>
          )}

          {results.matchedTasks.length > 0 && (
            <div className="py-1.5">
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Tasks
              </p>
              {results.matchedTasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onSelectTask(t.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-50"
                >
                  <span className="flex min-w-0 items-center gap-2 font-medium text-slate-800">
                    <ClipboardList className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                    <span className="truncate">{t.title}</span>
                  </span>
                  <StatusBadge status={t.status} />
                </button>
              ))}
            </div>
          )}

          {results.matchedMembers.length > 0 && (
            <div className="py-1.5">
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Team Members
              </p>
              {results.matchedMembers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    navigate('/teams');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {m.full_name}
                  </span>
                  <span className="text-[11px] text-slate-500">{m.specialization}</span>
                </button>
              ))}
            </div>
          )}

          {results.matchedPages.length === 0 &&
            results.matchedTasks.length === 0 &&
            results.matchedMembers.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-500">
                No matching pages, tasks, or members found.
              </p>
            )}
        </div>
      </div>
    </div>
  );
}
