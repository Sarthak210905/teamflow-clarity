import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Columns3,
  Copy,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Table as TableIcon,
  Trash2,
  Users,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { TaskDetailDrawer } from '../components/TaskDetailDrawer';
import { TaskFormModal } from '../components/TaskFormModal';
import { useTeamFlow } from '../context/TeamFlowContext';
import type { Task, TaskPriority, TaskStatus } from '../types/teamflow';
import { exportToCsv } from '../utils/csv';
import { formatTaskDeadline } from '../utils/dates';

const BOARD_COLUMNS: TaskStatus[] = [
  'Not Started',
  'In Progress',
  'Submitted for Review',
  'Revision Required',
  'Approved',
  'Blocked',
];

export function AllTasksPage() {
  const { state, currentUser, actions } = useTeamFlow();
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState('All');
  const [memberFilter, setMemberFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'All'>('All');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'All'>('All');
  const [sortAsc, setSortAsc] = useState(true);
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAssigneeId, setBulkAssigneeId] = useState('');
  const [modalState, setModalState] = useState<{
    task?: Task;
    duplicateFrom?: Task;
  } | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);

  const isAdmin = currentUser?.role === 'admin';
  const profileMap = useMemo(
    () => new Map(state.profiles.map((p) => [p.id, p])),
    [state.profiles]
  );
  const teamMap = useMemo(
    () => new Map(state.teams.map((t) => [t.id, t])),
    [state.teams]
  );

  const hasActiveFilters =
    search.trim() !== '' ||
    teamFilter !== 'All' ||
    memberFilter !== 'All' ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All';

  function resetFilters() {
    setSearch('');
    setTeamFilter('All');
    setMemberFilter('All');
    setStatusFilter('All');
    setPriorityFilter('All');
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.tasks
      .filter((t) => {
        if (teamFilter !== 'All' && t.team_id !== teamFilter) return false;
        if (statusFilter !== 'All' && t.status !== statusFilter) return false;
        if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
        const assignees = state.taskAssignees
          .filter((a) => a.task_id === t.id)
          .map((a) => a.user_id);
        if (memberFilter !== 'All' && !assignees.includes(memberFilter)) return false;
        if (q) {
          const names = assignees
            .map((id) => profileMap.get(id)?.full_name.toLowerCase() ?? '')
            .join(' ');
          return (
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            t.deliverable.toLowerCase().includes(q) ||
            names.includes(q)
          );
        }
        return true;
      })
      .sort((a, b) =>
        sortAsc
          ? a.due_day_offset - b.due_day_offset
          : b.due_day_offset - a.due_day_offset
      );
  }, [
    state.tasks,
    state.taskAssignees,
    search,
    teamFilter,
    memberFilter,
    statusFilter,
    priorityFilter,
    sortAsc,
    profileMap,
  ]);

  function handleExportCsv() {
    exportToCsv(
      'teamflow-tasks.csv',
      ['Title', 'Team', 'Assignees', 'Priority', 'Status', 'Deadline', 'Deliverable'],
      filtered.map((t) => {
        const assignees = state.taskAssignees
          .filter((a) => a.task_id === t.id)
          .map((a) => profileMap.get(a.user_id)?.full_name ?? '')
          .join('; ');
        return [
          t.title,
          teamMap.get(t.team_id)?.name ?? '',
          assignees,
          t.priority,
          t.status,
          formatTaskDeadline(t, state.projectSettings),
          t.deliverable,
        ];
      })
    );
  }

  async function handleBulkAssign() {
    if (!bulkAssigneeId || selectedIds.length === 0) return;
    for (const id of selectedIds) {
      const existing = state.taskAssignees
        .filter((a) => a.task_id === id)
        .map((a) => a.user_id);
      const merged = Array.from(new Set([...existing, bulkAssigneeId]));
      await actions.updateTask(id, { assigneeIds: merged });
    }
    setSelectedIds([]);
    setBulkAssigneeId('');
  }

  return (
    <div className="space-y-5">
      {/* Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            All Tasks
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Showing {filtered.length} of {state.tasks.length} tasks across Team 1 &amp;
            Team 2
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                viewMode === 'table'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                viewMode === 'board'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Board
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setModalState({})}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Task
            </button>
          )}
        </div>
      </div>

      {/* Minimalistic Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks, deliverables, or members..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          aria-label="Filter by team"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="All">All Teams</option>
          {state.teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name.split('—')[0].trim()}
            </option>
          ))}
        </select>

        <select
          value={memberFilter}
          onChange={(e) => setMemberFilter(e.target.value)}
          aria-label="Filter by member"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="All">All Members</option>
          {state.profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'All')}
          aria-label="Filter by status"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="All">All Statuses</option>
          {BOARD_COLUMNS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'All')}
          aria-label="Filter by priority"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="All">All Priorities</option>
          {(['Low', 'Medium', 'High', 'Urgent'] as const).map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setSortAsc((s) => !s)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          Due {sortAsc ? '↑' : '↓'}
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      {/* Bulk Assign Bar */}
      {isAdmin && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-blue-900">
            <Users className="h-4 w-4" />
            {selectedIds.length} task(s) selected
          </span>
          <div className="flex items-center gap-2">
            <select
              value={bulkAssigneeId}
              onChange={(e) => setBulkAssigneeId(e.target.value)}
              className="rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="">Add member to selected...</option>
              {state.profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleBulkAssign()}
              disabled={!bulkAssigneeId}
              className="rounded-lg bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Bulk Assign
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg px-2 py-1.5 text-slate-600 hover:bg-blue-100"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {viewMode === 'board' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {BOARD_COLUMNS.map((colStatus) => {
            const colTasks = filtered.filter((t) => t.status === colStatus);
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
                    colTasks.map((task) => {
                      const firstAssignee = state.taskAssignees.find(
                        (a) => a.task_id === task.id
                      );
                      const assignee = firstAssignee
                        ? profileMap.get(firstAssignee.user_id)
                        : null;
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => setDetailTaskId(task.id)}
                          className="w-full rounded-lg border border-slate-200 bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-blue-300"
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
                          <p className="mt-1.5 text-[11px] text-slate-500">
                            {assignee?.full_name ?? 'Unassigned'}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  {isAdmin && (
                    <th className="w-10 px-4 py-3.5">
                      <input
                        type="checkbox"
                        aria-label="Select all tasks"
                        checked={
                          filtered.length > 0 && selectedIds.length === filtered.length
                        }
                        onChange={(e) =>
                          setSelectedIds(
                            e.target.checked ? filtered.map((t) => t.id) : []
                          )
                        }
                      />
                    </th>
                  )}
                  <th className="px-4 py-3.5">Task &amp; Deliverable</th>
                  <th className="px-4 py-3.5">Team</th>
                  <th className="px-4 py-3.5">Assignees</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-4 py-3.5">Deadline</th>
                  <th className="px-4 py-3.5">Status</th>
                  {isAdmin && <th className="px-4 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 8 : 6}
                      className="px-4 py-10 text-center text-sm text-slate-500"
                    >
                      No tasks match your current filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((task) => {
                    const assignees = state.taskAssignees
                      .filter((a) => a.task_id === task.id)
                      .map((a) => profileMap.get(a.user_id))
                      .filter((p): p is NonNullable<typeof p> => Boolean(p));

                    return (
                      <tr
                        key={task.id}
                        className="group hover:bg-slate-50/80"
                      >
                        {isAdmin && (
                          <td className="px-4 py-3.5">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(task.id)}
                              onChange={() =>
                                setSelectedIds((prev) =>
                                  prev.includes(task.id)
                                    ? prev.filter((x) => x !== task.id)
                                    : [...prev, task.id]
                                )
                              }
                            />
                          </td>
                        )}
                        <td
                          onClick={() => setDetailTaskId(task.id)}
                          className="max-w-sm cursor-pointer px-4 py-3.5"
                        >
                          <p className="font-medium text-slate-900 group-hover:text-blue-600">
                            {task.title}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {task.deliverable}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                          {teamMap.get(task.team_id)?.name.split('—')[0].trim()}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            {assignees.slice(0, 2).map((a) => (
                              <span
                                key={a.id}
                                title={a.full_name}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-[10px] font-semibold text-white"
                              >
                                {a.avatar_initials}
                              </span>
                            ))}
                            {assignees.length > 2 && (
                              <span className="text-[11px] font-medium text-slate-500">
                                +{assignees.length - 2}
                              </span>
                            )}
                            {assignees.length === 1 && (
                              <span className="text-xs text-slate-700">
                                {assignees[0].full_name}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <PriorityBadge priority={task.priority} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-slate-700">
                          {formatTaskDeadline(task, state.projectSettings)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <StatusBadge status={task.status} />
                        </td>
                        {isAdmin && (
                          <td className="whitespace-nowrap px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setModalState({ task })}
                                title="Edit task"
                                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setModalState({ duplicateFrom: task })}
                                title="Duplicate task"
                                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void actions.deleteTask(task.id)}
                                title="Delete task"
                                className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalState && (
        <TaskFormModal
          task={modalState.task}
          duplicateFrom={modalState.duplicateFrom}
          onClose={() => setModalState(null)}
        />
      )}
      {detailTaskId && (
        <TaskDetailDrawer
          taskId={detailTaskId}
          onClose={() => setDetailTaskId(null)}
        />
      )}
    </div>
  );
}
