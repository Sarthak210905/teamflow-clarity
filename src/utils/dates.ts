import type { ProjectSettings, Task } from '../types/teamflow';

export function resolveOffsetDate(
  projectStartDate: string | null,
  dayOffset: number
): string | null {
  if (!projectStartDate) return null;
  const base = new Date(`${projectStartDate}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return null;
  base.setUTCDate(base.getUTCDate() + (dayOffset - 1));
  return base.toISOString().slice(0, 10);
}

export function getTaskDueDate(task: Task, settings: ProjectSettings): string | null {
  return task.due_date ?? resolveOffsetDate(settings.start_date, task.due_day_offset);
}

export function getTaskStartDate(task: Task, settings: ProjectSettings): string | null {
  return task.start_date ?? resolveOffsetDate(settings.start_date, task.start_day_offset);
}

export function formatTaskDeadline(task: Task, settings: ProjectSettings): string {
  const actual = getTaskDueDate(task, settings);
  if (actual) return actual;
  return `Day ${task.due_day_offset}`;
}

export function isTaskOverdue(
  task: Task,
  settings: ProjectSettings,
  todayIso: string = new Date().toISOString().slice(0, 10)
): boolean {
  if (task.status === 'Approved') return false;
  const due = getTaskDueDate(task, settings);
  if (!due) return false;
  return due < todayIso;
}
