import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useTeamFlow } from '../context/TeamFlowContext';

export function DailyUpdatesPage() {
  const { state, currentUser, actions } = useTeamFlow();
  const today = new Date().toISOString().slice(0, 10);

  const [updateDate, setUpdateDate] = useState(today);
  const [completedToday, setCompletedToday] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockerDescription, setBlockerDescription] = useState('');
  const [needsHelp, setNeedsHelp] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  if (!currentUser) return null;
  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
  const feed = [...state.dailyUpdates].sort((a, b) =>
    b.update_date.localeCompare(a.update_date)
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    if (!completedToday.trim() || !nextSteps.trim()) {
      setError('Please answer both what you completed today and what you are working on next.');
      return;
    }
    if (isBlocked && !blockerDescription.trim()) {
      setError('Please describe the blocker issue.');
      return;
    }
    setSaving(true);
    try {
      await actions.submitDailyUpdate({
        user_id: currentUser!.id,
        update_date: updateDate,
        completed_today: completedToday.trim(),
        next_steps: nextSteps.trim(),
        is_blocked: isBlocked,
        blocker_description: isBlocked ? blockerDescription.trim() : '',
        needs_leadership_help: needsHelp,
      });
      setCompletedToday('');
      setNextSteps('');
      setIsBlocked(false);
      setBlockerDescription('');
      setNeedsHelp(false);
      setSavedMsg('Daily update recorded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save daily update.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Daily Updates</h1>
        <p className="text-sm text-slate-500">
          Submit your daily progress check-in and view the chronological team feed.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            Check-In for {currentUser.full_name}
          </h2>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          {savedMsg && (
            <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {savedMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">Date</label>
            <input
              type="date"
              value={updateDate}
              onChange={(e) => setUpdateDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              1. What did I complete today? *
            </label>
            <textarea
              rows={3}
              value={completedToday}
              onChange={(e) => setCompletedToday(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              2. What am I working on next? *
            </label>
            <textarea
              rows={2}
              value={nextSteps}
              onChange={(e) => setNextSteps(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isBlocked}
              onChange={(e) => setIsBlocked(e.target.checked)}
            />
            3. Am I blocked?
          </label>

          {isBlocked && (
            <div>
              <label className="block text-xs font-medium text-slate-700">
                4. If blocked, what is the issue? *
              </label>
              <textarea
                rows={2}
                value={blockerDescription}
                onChange={(e) => setBlockerDescription(e.target.value)}
                className="mt-1 w-full rounded-lg border border-rose-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={needsHelp}
              onChange={(e) => setNeedsHelp(e.target.checked)}
            />
            5. Do I need help from leadership?
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Submitting...' : 'Submit Daily Update'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Chronological Feed ({feed.length})
          </h2>
          {feed.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No daily updates submitted yet.
            </div>
          ) : (
            feed.map((u) => {
              const member = profileMap.get(u.user_id);
              return (
                <div
                  key={u.id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-white">
                        {member?.avatar_initials ?? 'TM'}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {member?.full_name}
                        </p>
                        <p className="text-xs text-slate-500">{member?.specialization}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {u.needs_leadership_help && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                          Needs Lead Help
                        </span>
                      )}
                      {u.is_blocked && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-800">
                          Blocked
                        </span>
                      )}
                      <span className="text-xs tabular-nums text-slate-500">
                        {u.update_date}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 space-y-2 text-xs text-slate-700">
                    <p>
                      <strong>Completed:</strong> {u.completed_today}
                    </p>
                    <p>
                      <strong>Next:</strong> {u.next_steps}
                    </p>
                    {u.is_blocked && u.blocker_description && (
                      <p className="text-rose-700">
                        <strong>Blocker:</strong> {u.blocker_description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
