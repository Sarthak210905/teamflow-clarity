import { useState } from 'react';
import { CheckCircle2, ShieldCheck, User } from 'lucide-react';
import { useTeamFlow } from '../context/TeamFlowContext';
import type { UserRole } from '../types/teamflow';

export function SettingsPage() {
  const { state, currentUser, actions } = useTeamFlow();

  const [fullName, setFullName] = useState(currentUser?.full_name ?? '');
  const [specialization, setSpecialization] = useState(currentUser?.specialization ?? '');

  const [startDate, setStartDate] = useState(state.projectSettings.start_date ?? '');
  const [endDate, setEndDate] = useState(state.projectSettings.end_date ?? '');
  const [timezone, setTimezone] = useState(state.projectSettings.timezone);
  const [reminderDays, setReminderDays] = useState(state.projectSettings.reminder_days);
  const [workingDays, setWorkingDays] = useState<string[]>(
    state.projectSettings.working_days
  );

  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');

  if (!currentUser) return null;
  const isAdmin = currentUser.role === 'admin';

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSavedNotice('');
    try {
      await actions.updateProfile(currentUser!.id, {
        full_name: fullName.trim(),
        specialization: specialization.trim(),
      });
      setSavedNotice('Personal profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    }
  }

  async function handleProjectSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSavedNotice('');
    try {
      await actions.updateSettings({
        start_date: startDate || null,
        end_date: endDate || null,
        timezone,
        reminder_days: Number(reminderDays) || 2,
        working_days: workingDays,
      });
      setSavedNotice('Project settings saved. Roadmap dates updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save project settings.');
    }
  }

  function toggleDay(day: string) {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500">
          Manage your profile{isAdmin ? ', official project kickoff date, and team roles' : ''}.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {savedNotice}
        </div>
      )}

      <form
        onSubmit={handleProfileSave}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <User className="h-4 w-4 text-slate-500" />
          My Profile
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Specialization / Role Title
            </label>
            <input
              type="text"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
        >
          Save Profile
        </button>
      </form>

      {isAdmin && (
        <>
          <form
            onSubmit={handleProjectSave}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              Project Schedule &amp; Kickoff Configuration
            </h2>
            <p className="text-xs text-slate-500">
              Setting the official Project Start Date automatically resolves Day 1–30 and
              12-month milestone dates across TeamFlow.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Official Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Target End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Timezone
                </label>
                <input
                  type="text"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Reminder Lead Time (days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={reminderDays}
                  onChange={(e) => setReminderDays(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700">
                Working Days
              </span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                      workingDays.includes(d)
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Save Project Settings
            </button>
          </form>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">
              Member Roles &amp; Supabase Auth Invites (14 Members)
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              Assign permission levels (`admin`, `reviewer`, `member`) and record
              invited member emails. Never expose private credentials.
            </p>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Name</th>
                    <th className="px-3 py-2.5">Specialization</th>
                    <th className="px-3 py-2.5">Invited Email</th>
                    <th className="px-3 py-2.5">Permission Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.profiles.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        {p.full_name}
                      </td>
                      <td className="px-3 py-2 text-slate-600">{p.specialization}</td>
                      <td className="px-3 py-2">
                        <input
                          type="email"
                          defaultValue={p.email ?? ''}
                          placeholder="Not invited yet"
                          onBlur={(e) => {
                            const val = e.target.value.trim() || null;
                            if (val !== p.email) {
                              void actions.updateProfile(p.id, { email: val });
                            }
                          }}
                          className="w-48 rounded border border-slate-200 px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={p.role}
                          onChange={(e) =>
                            void actions.updateProfile(p.id, {
                              role: e.target.value as UserRole,
                            })
                          }
                          className="rounded border border-slate-200 px-2 py-1 text-xs"
                        >
                          <option value="admin">Admin (Project Lead)</option>
                          <option value="reviewer">Reviewer</option>
                          <option value="member">Team Member</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
