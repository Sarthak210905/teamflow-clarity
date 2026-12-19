import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  ShieldAlert,
  ThumbsUp,
  XCircle,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { useTeamFlow } from '../context/TeamFlowContext';
import type { ReviewDecision } from '../types/teamflow';

export function ReviewsPage() {
  const { state, currentUser, actions } = useTeamFlow();
  const [commentsByTask, setCommentsByTask] = useState<Record<string, string>>({});
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!currentUser) return null;
  const isAdmin = currentUser.role === 'admin';
  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));

  const reviewQueue = state.tasks.filter((t) => {
    const isSubmittedOrRev =
      t.status === 'Submitted for Review' || t.status === 'Revision Required';
    if (!isSubmittedOrRev) return false;
    return isAdmin || t.reviewer_id === currentUser.id;
  });

  const approvedTasks = state.tasks.filter((t) => t.status === 'Approved');

  if (!isAdmin && !state.tasks.some((t) => t.reviewer_id === currentUser.id)) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-5 w-5" />
          Restricted to Project Leadership &amp; Designated Reviewers
        </div>
        <p className="mt-2">
          Only Sarthak Choukse, Pranjal Rai, or designated task reviewers can access
          the review queue.
        </p>
      </div>
    );
  }

  async function handleDecision(
    taskId: string,
    decision: Extract<ReviewDecision, 'Approved' | 'Revision Required' | 'Rejected' | 'Recommended'>
  ) {
    setError('');
    setBusyTaskId(taskId);
    try {
      await actions.reviewTask(taskId, decision, commentsByTask[taskId] ?? '');
      setCommentsByTask((prev) => ({ ...prev, [taskId]: '' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review action failed.');
    } finally {
      setBusyTaskId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Review &amp; Approval</h1>
        <p className="text-sm text-slate-500">
          Verify deliverables, inspect revision history, and record approvals. Final
          approval requires Project Leadership.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Awaiting Review ({reviewQueue.length})
        </h2>

        {reviewQueue.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No submitted tasks are awaiting review right now.
          </div>
        ) : (
          reviewQueue.map((task) => {
            const assignees = state.taskAssignees
              .filter((a) => a.task_id === task.id)
              .map((a) => profileMap.get(a.user_id)?.full_name)
              .filter(Boolean)
              .join(', ');
            const submissions = state.taskSubmissions.filter((s) => s.task_id === task.id);
            const reviews = state.reviewHistory.filter((r) => r.task_id === task.id);
            const latestSub = submissions[0];
            const isBusy = busyTaskId === task.id;

            return (
              <div
                key={task.id}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {task.title}
                      </h3>
                      <PriorityBadge priority={task.priority} />
                      <StatusBadge status={task.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Assigned to <strong>{assignees}</strong> · Expected:{' '}
                      {task.deliverable}
                    </p>
                  </div>
                  {latestSub?.attachment_url && (
                    <a
                      href={latestSub.attachment_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                    >
                      Open Deliverable <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {latestSub && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                    <p className="font-semibold text-slate-800">
                      Latest Submission (Revision #{latestSub.revision_number}) ·{' '}
                      {latestSub.submitted_at.slice(0, 10)}
                    </p>
                    <p className="mt-1 text-slate-700">{latestSub.submission_text}</p>
                  </div>
                )}

                {reviews.length > 0 && (
                  <div className="mt-3 space-y-1 text-xs text-slate-600">
                    <p className="font-semibold text-slate-700">Previous Reviews:</p>
                    {reviews.map((r) => (
                      <p key={r.id}>
                        <strong>{r.decision}</strong> by{' '}
                        {profileMap.get(r.reviewer_id)?.full_name}: {r.comments}
                      </p>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={commentsByTask[task.id] ?? ''}
                    onChange={(e) =>
                      setCommentsByTask((prev) => ({
                        ...prev,
                        [task.id]: e.target.value,
                      }))
                    }
                    placeholder="Review comments (required for Revision / Reject)..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    {isAdmin ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDecision(task.id, 'Approved')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDecision(task.id, 'Recommended')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        Recommend Approval
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDecision(task.id, 'Revision Required')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Request Revision
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDecision(task.id, 'Rejected')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>

      {approvedTasks.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Approved Tasks ({approvedTasks.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {approvedTasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between py-2 text-xs">
                <span className="font-medium text-slate-900">{t.title}</span>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
