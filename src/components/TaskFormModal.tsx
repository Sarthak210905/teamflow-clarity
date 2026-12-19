import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useTeamFlow } from '../context/TeamFlowContext';
import type { Task, TaskPriority, TaskStatus } from '../types/teamflow';

const taskSchema = z.object({
  title: z.string().min(3, 'Task title must be at least 3 characters.'),
  description: z.string().min(3, 'Description is required.'),
  deliverable: z.string().min(2, 'Expected deliverable is required.'),
  dodText: z.string(),
  team_id: z.string().min(1, 'Select a team.'),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
  start_day_offset: z.number().min(1).max(365),
  due_day_offset: z.number().min(1).max(365),
  start_date: z.string().optional(),
  due_date: z.string().optional(),
  milestone_id: z.string().optional(),
  reviewer_id: z.string().optional(),
  reference_links: z.string().optional(),
  status: z
    .enum([
      'Not Started',
      'In Progress',
      'Submitted for Review',
      'Revision Required',
      'Approved',
      'Blocked',
    ])
    .optional(),
  reopen_reason: z.string().optional(),
});

type TaskFormValues = z.infer<typeof taskSchema>;

interface TaskFormModalProps {
  task?: Task;
  duplicateFrom?: Task;
  onClose: () => void;
}

export function TaskFormModal({ task, duplicateFrom, onClose }: TaskFormModalProps) {
  const { state, actions } = useTeamFlow();
  const source = task ?? duplicateFrom;
  const isEditing = Boolean(task);

  const initialAssignees = source
    ? state.taskAssignees
        .filter((a) => a.task_id === source.id)
        .map((a) => a.user_id)
    : [];

  const initialDeps = source
    ? state.taskDependencies
        .filter((d) => d.task_id === source.id)
        .map((d) => d.depends_on_task_id)
    : [];

  const [assigneeIds, setAssigneeIds] = useState<string[]>(initialAssignees);
  const [dependencyIds, setDependencyIds] = useState<string[]>(initialDeps);
  const [submitError, setSubmitError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: duplicateFrom ? `${duplicateFrom.title} (Copy)` : (source?.title ?? ''),
      description: source?.description ?? '',
      deliverable: source?.deliverable ?? '',
      dodText: (source?.definition_of_done ?? []).join('\n'),
      team_id: source?.team_id ?? state.teams[0]?.id ?? '',
      priority: (source?.priority ?? 'Medium') as TaskPriority,
      start_day_offset: source?.start_day_offset ?? 1,
      due_day_offset: source?.due_day_offset ?? 7,
      start_date: source?.start_date ?? '',
      due_date: source?.due_date ?? '',
      milestone_id: source?.milestone_id ?? state.milestones[0]?.id ?? '',
      reviewer_id:
        source?.reviewer_id ??
        state.profiles.find((p) => p.role === 'admin')?.id ??
        '',
      reference_links: source?.reference_links ?? '',
      status: task?.status ?? 'Not Started',
      reopen_reason: '',
    },
  });

  const watchedStatus = watch('status');
  const isReopeningApproved =
    isEditing && task?.status === 'Approved' && watchedStatus && watchedStatus !== 'Approved';

  const toggleItem = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  async function onSubmit(values: TaskFormValues) {
    setSubmitError('');
    if (assigneeIds.length === 0) {
      setSubmitError('Select at least one assigned member.');
      return;
    }
    const dod = values.dodText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (isEditing && task) {
        await actions.updateTask(task.id, {
          title: values.title,
          description: values.description,
          deliverable: values.deliverable,
          definition_of_done: dod,
          team_id: values.team_id,
          priority: values.priority,
          start_day_offset: values.start_day_offset,
          due_day_offset: values.due_day_offset,
          start_date: values.start_date || null,
          due_date: values.due_date || null,
          milestone_id: values.milestone_id || null,
          reviewer_id: values.reviewer_id || null,
          reference_links: values.reference_links ?? '',
          status: values.status as TaskStatus,
          reopen_reason: values.reopen_reason || null,
          assigneeIds,
          dependencyIds,
        });
      } else {
        await actions.createTask({
          title: values.title,
          description: values.description,
          deliverable: values.deliverable,
          definition_of_done: dod,
          team_id: values.team_id,
          priority: values.priority,
          start_day_offset: values.start_day_offset,
          due_day_offset: values.due_day_offset,
          start_date: values.start_date || null,
          due_date: values.due_date || null,
          milestone_id: values.milestone_id || null,
          reviewer_id: values.reviewer_id || null,
          reference_links: values.reference_links ?? '',
          assigneeIds,
          dependencyIds,
        });
      }
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save task.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            {isEditing ? 'Edit Task' : duplicateFrom ? 'Duplicate Task' : 'Create New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-6">
          {submitError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {submitError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">Task Title *</label>
            <input
              {...register('title')}
              placeholder="e.g., Build PDF-to-text extraction script"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Description *</label>
            <textarea
              rows={2}
              {...register('description')}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Expected Deliverable *
              </label>
              <input
                {...register('deliverable')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
              {errors.deliverable && (
                <p className="mt-1 text-xs text-rose-600">{errors.deliverable.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Team *</label>
              <select
                {...register('team_id')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {state.teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Priority</label>
              <select
                {...register('priority')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {(['Low', 'Medium', 'High', 'Urgent'] as const).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Reviewer</label>
              <select
                {...register('reviewer_id')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {state.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} ({p.role === 'admin' ? 'Lead' : p.specialization})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Start Day Offset (Day 1 = Kickoff)
              </label>
              <input
                type="number"
                {...register('start_day_offset', { valueAsNumber: true })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Due Day Offset (e.g. Day 7, 14, 21, 30)
              </label>
              <input
                type="number"
                {...register('due_day_offset', { valueAsNumber: true })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Override Start Date (Optional)
              </label>
              <input
                type="date"
                {...register('start_date')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Override Due Date (Optional)
              </label>
              <input
                type="date"
                {...register('due_date')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Milestone</label>
              <select
                {...register('milestone_id')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="">None</option>
                {state.milestones.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Reference Links
              </label>
              <input
                {...register('reference_links')}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {isEditing && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">Status</label>
                <select
                  {...register('status')}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {(
                    [
                      'Not Started',
                      'In Progress',
                      'Submitted for Review',
                      'Revision Required',
                      'Approved',
                      'Blocked',
                    ] as const
                  ).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              {isReopeningApproved && (
                <div>
                  <label className="block text-xs font-medium text-rose-700">
                    Reopen Reason * (Required for Approved tasks)
                  </label>
                  <input
                    {...register('reopen_reason')}
                    placeholder="Why is this approved task being reopened?"
                    className="mt-1 w-full rounded-lg border border-rose-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Definition of Done (one checklist item per line)
            </label>
            <textarea
              rows={3}
              {...register('dodText')}
              placeholder="Script runs successfully&#10;Extracted text is readable"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Assigned Members * ({assigneeIds.length} selected)
            </label>
            <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2 sm:grid-cols-2 lg:grid-cols-3">
              {state.profiles.map((p) => {
                const checked = assigneeIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs ${
                      checked ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(assigneeIds, setAssigneeIds, p.id)}
                    />
                    <span className="truncate">{p.full_name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Dependencies ({dependencyIds.length} selected)
            </label>
            <div className="grid max-h-32 grid-cols-1 gap-1 overflow-y-auto rounded-lg border border-slate-200 p-2 sm:grid-cols-2">
              {state.tasks
                .filter((t) => t.id !== task?.id)
                .map((t) => {
                  const checked = dependencyIds.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className={`flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs ${
                        checked ? 'bg-amber-50 text-amber-900' : 'hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem(dependencyIds, setDependencyIds, t.id)}
                      />
                      <span className="truncate">{t.title}</span>
                    </label>
                  );
                })}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
