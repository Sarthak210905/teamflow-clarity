import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import { useTeamFlow } from '../context/TeamFlowContext';
import type { Task, TaskStatus } from '../types/teamflow';
import { formatTaskDeadline, getTaskStartDate } from '../utils/dates';
import { PriorityBadge, StatusBadge } from './StatusBadge';

interface TaskDetailDrawerProps {
  taskId: string;
  onClose: () => void;
}

export function TaskDetailDrawer({ taskId, onClose }: TaskDetailDrawerProps) {
  const { state, currentUser, actions } = useTeamFlow();
  const [submissionText, setSubmissionText] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [commentText, setCommentText] = useState('');
  const [localError, setLocalError] = useState('');
  const [busy, setBusy] = useState(false);

  const task: Task | undefined = state.tasks.find((t) => t.id === taskId);
  if (!task || !currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const assigneeIds = state.taskAssignees
    .filter((a) => a.task_id === task.id)
    .map((a) => a.user_id);
  const isAssigned = assigneeIds.includes(currentUser.id);
  const canMemberUpdate = (isAssigned || isAdmin) && task.status !== 'Approved';

  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
  const team = state.teams.find((t) => t.id === task.team_id);
  const reviewer = task.reviewer_id ? profileMap.get(task.reviewer_id) : null;

  const dependencies = state.taskDependencies
    .filter((d) => d.task_id === task.id)
    .map((d) => state.tasks.find((t) => t.id === d.depends_on_task_id))
    .filter((t): t is Task => Boolean(t));

  const incompleteDeps = dependencies.filter((d) => d.status !== 'Approved');
  const submissions = state.taskSubmissions.filter((s) => s.task_id === task.id);
  const reviews = state.reviewHistory.filter((r) => r.task_id === task.id);
  const comments = state.taskComments.filter((c) => c.task_id === task.id);

  async function handleStatusChange(
    status: Extract<TaskStatus, 'Not Started' | 'In Progress' | 'Blocked'>
  ) {
    setLocalError('');
    setBusy(true);
    try {
      await actions.updateMemberStatus(task!.id, status);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeliverableSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLocalError('');
    setBusy(true);
    try {
      await actions.submitDeliverable(task!.id, submissionText, attachmentUrl);
      setSubmissionText('');
      setAttachmentUrl('');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setLocalError('');
    setBusy(true);
    try {
      await actions.addComment(task!.id, commentText);
      setCommentText('');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Comment failed.');
    } finally {
      setBusy(false);
    }
  }

  const startActual = getTaskStartDate(task, state.projectSettings);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div className="space-y-1 pr-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
              <span className="text-xs text-slate-500">{team?.name}</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900">{task.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {localError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {localError}
            </div>
          )}

          {incompleteDeps.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="h-4 w-4" />
                Upstream Dependencies Not Yet Approved ({incompleteDeps.length})
              </div>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                {incompleteDeps.map((dep) => (
                  <li key={dep.id}>
                    {dep.title} — <strong>{dep.status}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div>
              <span className="text-slate-500">Assigned To</span>
              <p className="mt-0.5 font-medium text-slate-900">
                {assigneeIds.map((id) => profileMap.get(id)?.full_name).filter(Boolean).join(', ') ||
                  'Unassigned'}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Reviewer</span>
              <p className="mt-0.5 font-medium text-slate-900">
                {reviewer?.full_name ?? 'Leadership'}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Start</span>
              <p className="mt-0.5 font-medium text-slate-900">
                {startActual ?? `Day ${task.start_day_offset}`}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Deadline</span>
              <p className="mt-0.5 font-medium text-slate-900">
                {formatTaskDeadline(task, state.projectSettings)}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Description &amp; Expected Deliverable
            </h3>
            <p className="mt-1.5 text-sm text-slate-700">{task.description}</p>
            <p className="mt-2 text-xs text-slate-600">
              <strong>Deliverable:</strong> {task.deliverable}
            </p>
            {task.reference_links && (
              <a
                href={task.reference_links}
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
              >
                Reference Link <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {task.definition_of_done.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Definition of Done
              </h3>
              <ul className="mt-2 space-y-1.5">
                {task.definition_of_done.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {canMemberUpdate && (
            <div className="space-y-4 rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Update Progress
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {(['Not Started', 'In Progress', 'Blocked'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={busy || task.status === st}
                      onClick={() => void handleStatusChange(st)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        task.status === st
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleDeliverableSubmit} className="space-y-2.5 border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-800">
                  Submit Deliverable for Review
                </p>
                <textarea
                  rows={2}
                  value={submissionText}
                  onChange={(e) => setSubmissionText(e.target.value)}
                  placeholder="Describe what you completed, test results, or notes for the reviewer..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="url"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="Deliverable URL (GitHub PR, Drive doc, Colab, etc.)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit for Review
                </button>
              </form>
            </div>
          )}

          {submissions.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Submission History ({submissions.length})
              </h3>
              <div className="mt-2 space-y-2">
                {submissions.map((sub) => {
                  const submitter = profileMap.get(sub.submitted_by);
                  return (
                    <div
                      key={sub.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">
                          Revision #{sub.revision_number} · {submitter?.full_name}
                        </span>
                        <span className="text-slate-400">{sub.submitted_at.slice(0, 10)}</span>
                      </div>
                      {sub.submission_text && (
                        <p className="mt-1 text-slate-700">{sub.submission_text}</p>
                      )}
                      {sub.attachment_url && (
                        <a
                          href={sub.attachment_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                        >
                          Attachment Link <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {reviews.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Review History
              </h3>
              <div className="mt-2 space-y-2">
                {reviews.map((rev) => {
                  const revUser = profileMap.get(rev.reviewer_id);
                  return (
                    <div
                      key={rev.id}
                      className="rounded-lg border border-slate-200 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">
                          {rev.decision} — {revUser?.full_name}
                        </span>
                        <span className="text-slate-400">{rev.created_at.slice(0, 10)}</span>
                      </div>
                      <p className="mt-1 text-slate-700">{rev.comments}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <MessageSquare className="h-3.5 w-3.5" />
              Comments ({comments.length})
            </h3>
            <form onSubmit={handleCommentSubmit} className="mt-2 flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Post
              </button>
            </form>
            <div className="mt-2 space-y-2">
              {comments.map((c) => {
                const author = profileMap.get(c.author_id);
                return (
                  <div key={c.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                    <span className="font-semibold text-slate-900">
                      {author?.full_name}:{' '}
                    </span>
                    <span className="text-slate-700">{c.comment}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
