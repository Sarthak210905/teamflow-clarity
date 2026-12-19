import { useMemo, useState } from 'react';
import { Columns3, LayoutGrid, Table as TableIcon } from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { TaskDetailDrawer } from '../components/TaskDetailDrawer';
import { useTeamFlow } from '../context/TeamFlowContext';
import type { TaskStatus } from '../types/teamflow';
import { formatTaskDeadline, isTaskOverdue } from '../utils/dates';

type FilterTab = 'All' | TaskStatus | 'Overdue';

const FILTERS: FilterTab[] = [
  'All',
  'Not Started',
  'In Progress',
  'Submitted for Review',
  'Revision Required',
  'Approved',
  'Blocked',
  'Overdue',
];

const BOARD_COLUMNS: TaskStatus[] = [
  'Not Started',
  'In Progress',
  'Submitted for Review',
  'Revision Required',
  'Approved',
  'Blocked',
];

export function MyTasksPage() {
  const { state, currentUser } = useTeamFlow();
  const [filter, setFilter] = useState<FilterTab>('All');
  const [viewMode, setViewMode] = useState<'cards' | 'table' | 'board'>('cards');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const profileMap = useMemo(
    () => new Map(state.profiles.map((p) => [p.id, p])),
    [state.profiles]
  );

  if (!currentUser) return null;

  const myTaskIds = new Set(
    state.taskAssignees
      .filter((a) => a.user_id === currentUser.id)
      .map((a) => a.task_id)
  );

  const myTasks = state.tasks
    .filter((t) => myTaskIds.has(t.id))
    .sort((a, b) => a.due_day_offset - b.due_day_offset);

  const filtered = myTasks.filter((t) => {
    if (filter === 'All') return true;
    if (filter === 'Overdue') return isTaskOverdue(t, state.projectSettings);
    return t.status === filter;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            My Tasks
          </h1>
          <p className="text-sm text-slate-500">
            Tasks assigned to <strong>{currentUser.full_name}</strong> ({myTasks.length}{' '}
            total) — click any task to update status or submit your deliverable.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              viewMode === 'cards' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Cards
          </button>
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              viewMode === 'board' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              viewMode === 'table' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TableIcon className="h-3.5 w-3.5" />
            Table
          </button>
        </div>
      </div>

      {viewMode !== 'board' && (
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                filter === f
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      )}

      {viewMode === 'board' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {BOARD_COLUMNS.map((colStatus) => {
            const colTasks = myTasks.filter((t) => t.status === colStatus);
            return (
              <div
                key={colStatus}
                className="flex w-72 shrink-0 flex-col rounded-xl border border-slate-200 bg-slate-100/70 p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <StatusBadge status={colStatus} />
                  <span className="text-xs font-semibold tabular-nums text-slate-500">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-[11px] text-slate-400">
                      No tasks
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setSelectedTaskId(task.id)}
                        className="w-full rounded-lg border border-slate-200 bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-blue-300"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <PriorityBadge priority={task.priority} />
                          <span className="text-[11px] tabular-nums text-slate-500">
                            {formatTaskDeadline(task, state.projectSettings)}
                          </span>
                        </div>
                        <p className="mt-2 text-xs font-semibold text-slate-900">
                          {task.title}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">
                          {task.deliverable}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No tasks match the <strong>{filter}</strong> filter.
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((task) => {
            const reviewer = task.reviewer_id ? profileMap.get(task.reviewer_id) : null;
            const depCount = state.taskDependencies.filter(
              (d) => d.task_id === task.id
            ).length;
            const commentCount = state.taskComments.filter(
              (c) => c.task_id === task.id
            ).length;
            const subCount = state.taskSubmissions.filter(
              (s) => s.task_id === task.id
            ).length;

            return (
              <div
                key={task.id}
                onClick={() => setSelectedTaskId(task.id)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-blue-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status={task.status} />
                  <PriorityBadge priority={task.priority} />
                </div>
                <h2 className="mt-2.5 text-sm font-semibold text-slate-900">
                  {task.title}
                </h2>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  {task.description}
                </p>
                <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  <strong>Deliverable:</strong> {task.deliverable}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    Due: <strong>{formatTaskDeadline(task, state.projectSettings)}</strong>
                  </span>
                  <span>Reviewer: {reviewer?.full_name ?? 'Leadership'}</span>
                </div>
                <div className="mt-2 flex gap-3 text-[11px] text-slate-400">
                  <span>{depCount} dependencies</span>
                  <span>{subCount} submissions</span>
                  <span>{commentCount} comments</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-medium text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Reviewer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((task) => {
                  const reviewer = task.reviewer_id
                    ? profileMap.get(task.reviewer_id)
                    : null;
                  return (
                    <tr
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="cursor-pointer hover:bg-slate-50"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {task.title}
                      </td>
                      <td className="px-4 py-3">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-700">
                        {formatTaskDeadline(task, state.projectSettings)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {reviewer?.full_name ?? 'Leadership'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedTaskId && (
        <TaskDetailDrawer
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
        />
      )}
    </div>
  );
}
