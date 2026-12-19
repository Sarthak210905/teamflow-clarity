import { Download, ShieldAlert } from 'lucide-react';
import { useTeamFlow } from '../context/TeamFlowContext';
import { exportToCsv } from '../utils/csv';
import { formatTaskDeadline, isTaskOverdue } from '../utils/dates';

export function ReportsPage() {
  const { state, currentUser } = useTeamFlow();

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-5 w-5" />
          Restricted to Project Leadership
        </div>
        <p className="mt-2">Only Sarthak Choukse and Pranjal Rai can generate and export project reports.</p>
      </div>
    );
  }

  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
  const teamMap = new Map(state.teams.map((t) => [t.id, t]));

  const reports = [
    {
      title: 'Daily Progress Report',
      description: `${state.dailyUpdates.length} daily standup entries across team members.`,
      onExport: () =>
        exportToCsv(
          'daily-progress-report.csv',
          ['Date', 'Member', 'Completed Today', 'Next Steps', 'Blocked', 'Blocker Details', 'Needs Lead Help'],
          state.dailyUpdates.map((u) => [
            u.update_date,
            profileMap.get(u.user_id)?.full_name ?? '',
            u.completed_today,
            u.next_steps,
            u.is_blocked ? 'Yes' : 'No',
            u.blocker_description,
            u.needs_leadership_help ? 'Yes' : 'No',
          ])
        ),
    },
    {
      title: 'Weekly Team Report',
      description: 'Task distribution and approval progress for Team 1 and Team 2.',
      onExport: () =>
        exportToCsv(
          'weekly-team-report.csv',
          ['Team', 'Total Tasks', 'Approved', 'In Progress', 'Submitted for Review', 'Blocked'],
          state.teams.map((t) => {
            const tt = state.tasks.filter((x) => x.team_id === t.id);
            return [
              t.name,
              tt.length,
              tt.filter((x) => x.status === 'Approved').length,
              tt.filter((x) => x.status === 'In Progress').length,
              tt.filter((x) => x.status === 'Submitted for Review').length,
              tt.filter((x) => x.status === 'Blocked').length,
            ];
          })
        ),
    },
    {
      title: 'Individual Performance Report',
      description: 'Assigned, approved, and overdue task counts for all 14 project members.',
      onExport: () =>
        exportToCsv(
          'individual-performance-report.csv',
          ['Member', 'Role', 'Assigned Tasks', 'Approved', 'In Progress', 'Overdue'],
          state.profiles.map((p) => {
            const ids = new Set(
              state.taskAssignees.filter((a) => a.user_id === p.id).map((a) => a.task_id)
            );
            const pt = state.tasks.filter((t) => ids.has(t.id));
            return [
              p.full_name,
              p.specialization,
              pt.length,
              pt.filter((t) => t.status === 'Approved').length,
              pt.filter((t) => t.status === 'In Progress').length,
              pt.filter((t) => isTaskOverdue(t, state.projectSettings)).length,
            ];
          })
        ),
    },
    {
      title: 'Task Completion Report',
      description: `All ${state.tasks.length} tasks with status, priority, and deadline.`,
      onExport: () =>
        exportToCsv(
          'task-completion-report.csv',
          ['Task', 'Team', 'Priority', 'Status', 'Deadline', 'Deliverable'],
          state.tasks.map((t) => [
            t.title,
            teamMap.get(t.team_id)?.name ?? '',
            t.priority,
            t.status,
            formatTaskDeadline(t, state.projectSettings),
            t.deliverable,
          ])
        ),
    },
    {
      title: 'Overdue Task Report',
      description: 'Tasks past their official deadline and not yet approved.',
      onExport: () => {
        const overdue = state.tasks.filter((t) =>
          isTaskOverdue(t, state.projectSettings)
        );
        exportToCsv(
          'overdue-task-report.csv',
          ['Task', 'Team', 'Status', 'Deadline'],
          overdue.map((t) => [
            t.title,
            teamMap.get(t.team_id)?.name ?? '',
            t.status,
            formatTaskDeadline(t, state.projectSettings),
          ])
        );
      },
    },
    {
      title: 'Milestone Report',
      description: '12-month roadmap milestones, ethics gates, and completion counts.',
      onExport: () =>
        exportToCsv(
          'milestone-report.csv',
          ['Milestone', 'Start Day', 'End Day', 'Ethics Required', 'Tasks', 'Approved'],
          state.milestones.map((m) => {
            const mt = state.tasks.filter((t) => t.milestone_id === m.id);
            return [
              m.title,
              m.start_day_offset,
              m.end_day_offset,
              m.ethics_required ? 'Yes' : 'No',
              mt.length,
              mt.filter((t) => t.status === 'Approved').length,
            ];
          })
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Reports &amp; Exports</h1>
        <p className="text-sm text-slate-500">
          Generate and download CSV reports directly from live project records.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {reports.map((r) => (
          <div
            key={r.title}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-slate-900">{r.title}</h2>
              <p className="mt-1.5 text-xs text-slate-600">{r.description}</p>
            </div>
            <button
              type="button"
              onClick={r.onExport}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
