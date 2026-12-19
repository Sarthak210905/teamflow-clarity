import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  Plus,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PriorityBadge } from '../components/StatusBadge';
import { TaskDetailDrawer } from '../components/TaskDetailDrawer';
import { TaskFormModal } from '../components/TaskFormModal';
import { useTeamFlow } from '../context/TeamFlowContext';
import { formatTaskDeadline, isTaskOverdue } from '../utils/dates';

const STATUS_COLORS: Record<string, string> = {
  'Not Started': '#94a3b8',
  'In Progress': '#2563eb',
  'Submitted for Review': '#d97706',
  'Revision Required': '#ea580c',
  Approved: '#059669',
  Blocked: '#e11d48',
};

export function OverviewPage() {
  const { state, currentUser } = useTeamFlow();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  if (!currentUser) return null;
  const isAdmin = currentUser.role === 'admin';
  const todayIso = new Date().toISOString().slice(0, 10);

  const totalMembers = state.profiles.length;
  const activeOrPending = state.tasks.filter((t) => t.status !== 'Approved').length;
  const completedTasks = state.tasks.filter((t) => t.status === 'Approved').length;
  const overdueTasks = state.tasks.filter((t) =>
    isTaskOverdue(t, state.projectSettings, todayIso)
  ).length;
  const awaitingReview = state.tasks.filter(
    (t) => t.status === 'Submitted for Review'
  ).length;
  const blockedTasks = state.tasks.filter((t) => t.status === 'Blocked').length;
  const overallPct = state.tasks.length
    ? Math.round((completedTasks / state.tasks.length) * 100)
    : 0;

  const myAssignedIds = new Set(
    state.taskAssignees
      .filter((a) => a.user_id === currentUser.id)
      .map((a) => a.task_id)
  );
  const myNextTask = state.tasks
    .filter((t) => myAssignedIds.has(t.id) && t.status !== 'Approved')
    .sort((a, b) => a.due_day_offset - b.due_day_offset)[0];

  const currentMilestone = state.milestones[0];

  const statusData = (
    [
      'Not Started',
      'In Progress',
      'Submitted for Review',
      'Revision Required',
      'Approved',
      'Blocked',
    ] as const
  ).map((status) => ({
    name: status,
    count: state.tasks.filter((t) => t.status === status).length,
    color: STATUS_COLORS[status],
  }));

  const teamComparisonData = state.teams.map((team) => {
    const teamTasks = state.tasks.filter((t) => t.team_id === team.id);
    const approved = teamTasks.filter((t) => t.status === 'Approved').length;
    const inProgress = teamTasks.filter((t) => t.status === 'In Progress').length;
    const notStarted = teamTasks.length - approved - inProgress;
    return {
      name: team.name.split('—')[0].trim(),
      Approved: approved,
      'In Progress': inProgress,
      Remaining: notStarted,
    };
  });

  const weeklyData = [
    { week: 'Week 1', minDay: 1, maxDay: 7 },
    { week: 'Week 2', minDay: 8, maxDay: 14 },
    { week: 'Week 3', minDay: 15, maxDay: 21 },
    { week: 'Week 4', minDay: 22, maxDay: 30 },
  ].map((w) => {
    const weekTasks = state.tasks.filter(
      (t) => t.due_day_offset >= w.minDay && t.due_day_offset <= w.maxDay
    );
    return {
      week: w.week,
      Completed: weekTasks.filter((t) => t.status === 'Approved').length,
      Planned: weekTasks.length,
    };
  });

  const upcomingDeadlines = [...state.tasks]
    .filter((t) => t.status !== 'Approved')
    .sort((a, b) => a.due_day_offset - b.due_day_offset)
    .slice(0, 5);

  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      {/* Clean Minimal Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Overview
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {currentMilestone ? currentMilestone.title : 'Clarity Under Pressure'} ·{' '}
            {state.projectSettings.start_date
              ? `Kickoff ${state.projectSettings.start_date}`
              : 'Relative Day 1–30 Schedule'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!isAdmin && myNextTask && (
            <button
              type="button"
              onClick={() => setSelectedTaskId(myNextTask.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Next Task <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Create Task
            </button>
          )}
        </div>
      </div>

      {/* 4 Balanced Minimal KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/all-tasks"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Open Tasks</span>
            <Clock className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900">
            {activeOrPending}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overdueTasks > 0 ? `${overdueTasks} overdue` : 'On schedule'}
          </p>
        </Link>

        <Link
          to={isAdmin ? '/reviews' : '/blockers'}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Awaiting Review</span>
            <FileCheck2 className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900">
            {awaitingReview}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {blockedTasks} blocked tasks
          </p>
        </Link>

        <Link
          to="/roadmap"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900">
            {overallPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {completedTasks} of {state.tasks.length} approved
          </p>
        </Link>

        <Link
          to="/teams"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Project Team</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900">
            {totalMembers}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            2 Leads · {state.teams.length} Technical Teams
          </p>
        </Link>
      </div>

      {/* Primary Graphs Row (50 / 50) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Task Status Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                Distribution across all {state.tasks.length} tasks
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData.filter((d) => d.count > 0)}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={2}
                  >
                    {statusData
                      .filter((d) => d.count > 0)
                      .map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {statusData.map((s) => (
                <div
                  key={s.name}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-600">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    {s.name}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {s.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Team Workload &amp; Progress
            </h2>
            <p className="text-xs text-slate-500">
              Team 1 (Data &amp; NLP) vs. Team 2 (Software &amp; Tool)
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamComparisonData} barSize={44}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="Approved" stackId="a" fill="#059669" />
                <Bar dataKey="In Progress" stackId="a" fill="#2563eb" />
                <Bar dataKey="Remaining" stackId="a" fill="#e2e8f0" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Secondary Graphs & Deadlines Row (50 / 50) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              30-Day Execution Velocity (Weeks 1–4)
            </h2>
            <p className="text-xs text-slate-500">
              Planned vs. approved tasks across Weeks 1–4
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} barSize={44}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar
                  dataKey="Planned"
                  fill="#dbeafe"
                  stroke="#2563eb"
                  strokeWidth={1}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Completed"
                  fill="#2563eb"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Upcoming Deadlines
              </h2>
              <p className="text-xs text-slate-500">Next 5 due deliverables</p>
            </div>
            <Link to="/all-tasks" className="text-xs font-medium text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingDeadlines.map((t) => {
              const firstAssignee = state.taskAssignees.find((a) => a.task_id === t.id);
              const assigneeName = firstAssignee
                ? profileMap.get(firstAssignee.user_id)?.full_name
                : 'Unassigned';
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTaskId(t.id)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-900">
                      {t.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {assigneeName} · {formatTaskDeadline(t, state.projectSettings)}
                    </p>
                  </div>
                  <PriorityBadge priority={t.priority} />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {showCreate && <TaskFormModal onClose={() => setShowCreate(false)} />}
      {selectedTaskId && (
        <TaskDetailDrawer
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
        />
      )}
    </div>
  );
}
