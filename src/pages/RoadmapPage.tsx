import { useState } from 'react';
import { Calendar, Columns3, List, ShieldAlert } from 'lucide-react';
import { useTeamFlow } from '../context/TeamFlowContext';
import { resolveOffsetDate } from '../utils/dates';

export function RoadmapPage() {
  const { state } = useTeamFlow();
  const [view, setView] = useState<'timeline' | 'month' | 'list'>('timeline');
  const startDate = state.projectSettings.start_date;
  const teamMap = new Map(state.teams.map((t) => [t.id, t]));

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Roadmap
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            12-Month Schedule · {state.projectPhases.length} Phases &amp;{' '}
            {state.milestones.length} Milestones ·{' '}
            {startDate ? `Kickoff ${startDate}` : 'Relative Day 1–365'}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          {(
            [
              { id: 'timeline', label: 'Timeline', icon: Calendar },
              { id: 'month', label: 'Month', icon: Columns3 },
              { id: 'list', label: 'List', icon: List },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  view === tab.id
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {view === 'timeline' && (
        <div className="space-y-4">
          {/* 12-Month Ruler */}
          <div className="hidden grid-cols-12 gap-1 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-center text-[11px] font-semibold text-slate-400 md:grid">
            {Array.from({ length: 12 }, (_, idx) => (
              <div key={idx}>M{idx + 1}</div>
            ))}
          </div>

          {state.projectPhases.map((phase) => {
            const phaseMilestones = state.milestones.filter(
              (m) => m.phase_id === phase.id
            );
            const leftPct = ((phase.start_month - 1) / 12) * 100;
            const widthPct = ((phase.end_month - phase.start_month + 1) / 12) * 100;

            return (
              <section
                key={phase.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {phase.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">{phase.description}</p>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-0.5 text-xs font-medium text-slate-700">
                    Months {phase.start_month}–{phase.end_month}
                  </span>
                </div>

                {/* 12-Month Gantt Bar */}
                <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{
                      marginLeft: `${leftPct}%`,
                      width: `${widthPct}%`,
                    }}
                  />
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {phaseMilestones.map((m) => {
                    const msTasks = state.tasks.filter((t) => t.milestone_id === m.id);
                    const done = msTasks.filter((t) => t.status === 'Approved').length;
                    const pct = msTasks.length
                      ? Math.round((done / msTasks.length) * 100)
                      : 0;
                    const actualStart = resolveOffsetDate(startDate, m.start_day_offset);
                    const actualEnd = resolveOffsetDate(startDate, m.end_day_offset);

                    return (
                      <div
                        key={m.id}
                        className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900">
                              {m.title}
                            </p>
                            <span className="shrink-0 rounded bg-white px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600 ring-1 ring-slate-200">
                              {actualStart && actualEnd
                                ? `${actualStart} → ${actualEnd}`
                                : `Day ${m.start_day_offset}–${m.end_day_offset}`}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                            {m.description}
                          </p>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-700">
                              {m.team_id
                                ? teamMap.get(m.team_id)?.name.split('—')[0].trim()
                                : 'All Teams'}
                            </span>
                            {m.ethics_required && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                                <ShieldAlert className="h-3 w-3" />
                                Ethics Gate
                              </span>
                            )}
                          </div>
                          <span className="tabular-nums">
                            {done}/{msTasks.length} tasks ({pct}%)
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {view === 'month' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 12 }, (_, idx) => idx + 1).map((month) => {
            const activePhases = state.projectPhases.filter(
              (p) => month >= p.start_month && month <= p.end_month
            );
            return (
              <div
                key={month}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Month {month}
                </p>
                <div className="mt-3 space-y-2">
                  {activePhases.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800"
                    >
                      {p.name}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'list' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Milestone</th>
                  <th className="px-5 py-3.5">Phase</th>
                  <th className="px-5 py-3.5">Team</th>
                  <th className="px-5 py-3.5">Window</th>
                  <th className="px-5 py-3.5">Ethics Gate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.milestones.map((m) => {
                  const phase = state.projectPhases.find((p) => p.id === m.phase_id);
                  const sDate = resolveOffsetDate(startDate, m.start_day_offset);
                  const eDate = resolveOffsetDate(startDate, m.end_day_offset);
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {m.title}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{phase?.name}</td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {m.team_id
                          ? teamMap.get(m.team_id)?.name.split('—')[0].trim()
                          : 'All Teams'}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums text-slate-700">
                        {sDate && eDate
                          ? `${sDate} → ${eDate}`
                          : `Day ${m.start_day_offset}–${m.end_day_offset}`}
                      </td>
                      <td className="px-5 py-3.5">
                        {m.ethics_required ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
                            Required
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
