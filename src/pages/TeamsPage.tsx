import { useState } from 'react';
import { Pencil, ShieldCheck, X } from 'lucide-react';
import { useTeamFlow } from '../context/TeamFlowContext';
import type { Team } from '../types/teamflow';
import { isTaskOverdue } from '../utils/dates';

export function TeamsPage() {
  const { state, currentUser, actions } = useTeamFlow();
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  if (!currentUser) return null;
  const isAdmin = currentUser.role === 'admin';
  const leads = state.profiles.filter((p) => p.role === 'admin');
  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));

  function openEdit(team: Team) {
    const currentIds = state.teamMembers
      .filter((tm) => tm.team_id === team.id)
      .map((tm) => tm.user_id);
    setSelectedIds(currentIds);
    setEditingTeam(team);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTeam) return;
    setSaving(true);
    try {
      await actions.updateTeamMembers(editingTeam.id, selectedIds);
      setEditingTeam(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Teams
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          {state.profiles.length} project members · {leads.length} Project Leads &amp;{' '}
          {state.teams.length} Technical Teams
        </p>
      </div>

      {/* Leadership Strip */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
          <ShieldCheck className="h-4 w-4 text-blue-600" />
          Project Leadership
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {leads.map((lead) => (
            <div
              key={lead.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                  {lead.avatar_initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {lead.full_name}
                  </p>
                  <p className="text-xs text-slate-500">{lead.specialization}</p>
                </div>
              </div>
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700">
                Admin
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 2 Technical Teams */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {state.teams.map((team) => {
          const memberships = state.teamMembers.filter((tm) => tm.team_id === team.id);
          const teamTasks = state.tasks.filter((t) => t.team_id === team.id);
          const approvedCount = teamTasks.filter((t) => t.status === 'Approved').length;
          const pct = teamTasks.length
            ? Math.round((approvedCount / teamTasks.length) * 100)
            : 0;

          return (
            <section
              key={team.id}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{team.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {team.description}
                  </p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openEdit(team)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                )}
              </div>

              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    {approvedCount} of {teamTasks.length} tasks approved
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {pct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
                {memberships.map((m) => {
                  const prof = profileMap.get(m.user_id);
                  if (!prof) return null;
                  const assignedIds = new Set(
                    state.taskAssignees
                      .filter((a) => a.user_id === prof.id)
                      .map((a) => a.task_id)
                  );
                  const memberTasks = state.tasks.filter((t) => assignedIds.has(t.id));
                  const active = memberTasks.filter((t) => t.status !== 'Approved').length;
                  const done = memberTasks.filter((t) => t.status === 'Approved').length;
                  const overdue = memberTasks.filter((t) =>
                    isTaskOverdue(t, state.projectSettings)
                  ).length;

                  return (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-semibold text-white">
                          {prof.avatar_initials}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            {prof.full_name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {prof.specialization}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                          {active} active
                        </span>
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                          {done} done
                        </span>
                        {overdue > 0 && (
                          <span className="rounded-md bg-rose-50 px-2 py-0.5 font-medium text-rose-700">
                            {overdue} overdue
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {editingTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Edit {editingTeam.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2 sm:grid-cols-2">
                {state.profiles
                  .filter((p) => p.role !== 'admin')
                  .map((p) => {
                    const checked = selectedIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={`flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-xs ${
                          checked ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(p.id)
                                ? prev.filter((x) => x !== p.id)
                                : [...prev, p.id]
                            )
                          }
                        />
                        <span>{p.full_name}</span>
                      </label>
                    );
                  })}
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingTeam(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  {saving ? 'Saving...' : 'Save Membership'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
