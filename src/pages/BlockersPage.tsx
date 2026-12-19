import { useState } from 'react';
import { AlertOctagon, Plus } from 'lucide-react';
import { SeverityBadge } from '../components/StatusBadge';
import { useTeamFlow } from '../context/TeamFlowContext';
import type { BlockerResolutionStatus, BlockerSeverity } from '../types/teamflow';

export function BlockersPage() {
  const { state, currentUser, actions } = useTeamFlow();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [relatedTaskId, setRelatedTaskId] = useState('');
  const [severity, setSeverity] = useState<BlockerSeverity>('Medium');
  const [assignedResolver, setAssignedResolver] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!currentUser) return null;
  const isAdmin = currentUser.role === 'admin';
  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
  const taskMap = new Map(state.tasks.map((t) => [t.id, t]));

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!title.trim() || !description.trim()) {
      setError('Blocker title and description are required.');
      return;
    }
    setSaving(true);
    try {
      await actions.createBlocker({
        title: title.trim(),
        description: description.trim(),
        related_task_id: relatedTaskId || null,
        severity,
        date_reported: new Date().toISOString().slice(0, 10),
        assigned_resolver: assignedResolver || null,
      });
      setTitle('');
      setDescription('');
      setRelatedTaskId('');
      setAssignedResolver('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to report blocker.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Blockers</h1>
        <p className="text-sm text-slate-500">
          Report technical, data, or dependency blockers and track resolution.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2"
        >
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Plus className="h-4 w-4 text-blue-600" />
            Report a Blocker
          </h2>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Scanned PDF fails OCR extraction"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Description *
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as BlockerSeverity)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {(['Low', 'Medium', 'High', 'Critical'] as const).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Assign Resolver
              </label>
              <select
                value={assignedResolver}
                onChange={(e) => setAssignedResolver(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Leadership</option>
                {state.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Related Task (Optional)
            </label>
            <select
              value={relatedTaskId}
              onChange={(e) => setRelatedTaskId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {state.tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Reporting...' : 'Report Blocker'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Active &amp; Resolved Blockers ({state.blockers.length})
          </h2>

          {state.blockers.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              <AlertOctagon className="mx-auto mb-2 h-6 w-6 text-slate-300" />
              No blockers reported.
            </div>
          ) : (
            state.blockers.map((b) => {
              const reporter = profileMap.get(b.reported_by);
              const resolver = b.assigned_resolver
                ? profileMap.get(b.assigned_resolver)
                : null;
              const relTask = b.related_task_id ? taskMap.get(b.related_task_id) : null;
              const canResolve = isAdmin || b.assigned_resolver === currentUser.id;

              return (
                <div
                  key={b.id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {b.title}
                        </h3>
                        <SeverityBadge severity={b.severity} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Reported by <strong>{reporter?.full_name}</strong> on{' '}
                        {b.date_reported}
                        {resolver ? ` · Resolver: ${resolver.full_name}` : ''}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        b.resolution_status === 'Resolved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : b.resolution_status === 'In Progress'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {b.resolution_status}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs text-slate-700">{b.description}</p>
                  {relTask && (
                    <p className="mt-1.5 text-xs text-slate-500">
                      <strong>Related Task:</strong> {relTask.title}
                    </p>
                  )}

                  {canResolve && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      {(['Open', 'In Progress', 'Resolved'] as BlockerResolutionStatus[]).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={b.resolution_status === st}
                            onClick={() =>
                              void actions.updateBlocker(
                                b.id,
                                st,
                                b.resolution_notes,
                                b.assigned_resolver
                              )
                            }
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                              b.resolution_status === st
                                ? 'border-blue-600 bg-blue-50 text-blue-700'
                                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            Mark {st}
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
