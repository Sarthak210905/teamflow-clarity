import { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { useTeamFlow } from '../context/TeamFlowContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface UnclaimedProfile {
  id: string;
  full_name: string;
  specialization: string;
  role: string;
}

export function AuthPage() {
  const { state, error: contextError, selectDemoUser, refreshData } = useTeamFlow();
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [unclaimed, setUnclaimed] = useState<UnclaimedProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const leads = state.profiles.filter((p) => p.role === 'admin');
  const members = state.profiles.filter((p) => p.role !== 'admin');

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    void (async () => {
      const [{ data: unclaimedData }, { data: authData }] = await Promise.all([
        supabase.rpc('list_unclaimed_profiles'),
        supabase.auth.getUser(),
      ]);
      if (authData?.user) {
        setSignedInEmail(authData.user.email ?? 'Authenticated User');
      }
      if (Array.isArray(unclaimedData)) {
        setUnclaimed(unclaimedData as UnclaimedProfile[]);
        if (unclaimedData.length > 0) {
          setSelectedProfileId((unclaimedData[0] as UnclaimedProfile).id);
        }
      }
    })();
  }, []);

  async function handleClaimExistingSession() {
    if (!supabase || !selectedProfileId) return;
    setError('');
    setBusy(true);
    try {
      const { error: claimErr } = await supabase.rpc('claim_profile', {
        p_profile_id: selectedProfileId,
      });
      if (claimErr) throw claimErr;
      await refreshData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not link profile. Make sure 003_auto_claim_profile.sql was run in Supabase.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (authTab === 'login') {
        const { data: loginData, error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        if (loginData.user) {
          setSignedInEmail(loginData.user.email ?? 'Authenticated User');
        }
        await refreshData();
      } else if (authTab === 'register') {
        if (!selectedProfileId) {
          throw new Error('Please select your name from the project roster.');
        }
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { claimed_profile_id: selectedProfileId },
          },
        });
        if (err) throw err;

        if (data.session) {
          const { error: claimErr } = await supabase.rpc('claim_profile', {
            p_profile_id: selectedProfileId,
          });
          if (claimErr) throw claimErr;
          await refreshData();
        } else {
          setNotice(
            'Account created! Check your email to confirm, then sign in — your profile will link automatically.'
          );
        }
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (err) throw err;
        setNotice('Password reset instructions sent to your email.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  const displayError = error || contextError;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
      {/* Left Brand Panel */}
      <aside className="flex flex-col justify-between bg-slate-900 px-8 py-10 text-white lg:w-[42%] lg:px-14 lg:py-12">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white">
            TF
          </div>
          <span className="text-lg font-bold tracking-tight">TeamFlow</span>
        </div>

        <div className="my-10 space-y-5 lg:my-0">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Clarity Under Pressure
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            Co-Designing Plain-Language Tools for Engineering Incident Communication
          </p>

          <div className="space-y-2.5 pt-2">
            {[
              '14 Members · 2 Technical Teams',
              '12-Month Roadmap · 5 Project Phases',
              'Role-Based Review & Safety Tracking',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3 rounded-xl bg-slate-800/80 px-4 py-2.5 text-xs font-medium text-slate-100"
              >
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                {item}
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-400">
          {state.projectSettings.institution} · {state.projectSettings.industry_partner}
        </p>
      </aside>

      {/* Right Auth Surface */}
      <main className="flex flex-1 items-center justify-center p-6 sm:p-10">
        {isSupabaseConfigured ? (
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-9">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {authTab === 'login'
                ? 'Sign in to TeamFlow'
                : authTab === 'register'
                  ? 'First-Time Setup'
                  : 'Reset Password'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Enter your workspace credentials or claim your profile.
            </p>

            {displayError && (
              <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {displayError}
              </div>
            )}
            {notice && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {notice}
              </div>
            )}

            {signedInEmail && (
              <div className="mt-4 space-y-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
                <p className="text-xs font-semibold text-blue-900">
                  Signed in as {signedInEmail} — Link Your Profile
                </p>
                <div className="flex flex-col gap-2">
                  <select
                    value={selectedProfileId}
                    onChange={(e) => setSelectedProfileId(e.target.value)}
                    className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs"
                  >
                    {unclaimed.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name} — {u.specialization}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy || !selectedProfileId}
                    onClick={() => void handleClaimExistingSession()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Link &amp; Enter TeamFlow
                  </button>
                </div>
              </div>
            )}

            <div className="mt-5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-medium">
              {(
                [
                  ['login', 'Sign In'],
                  ['register', 'First-Time'],
                  ['reset', 'Reset'],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setAuthTab(tab);
                    setError('');
                    setNotice('');
                  }}
                  className={`rounded-lg py-1.5 transition ${
                    authTab === tab
                      ? 'bg-white font-semibold text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
              {authTab === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Select Your Name
                  </label>
                  <div className="relative mt-1.5">
                    <UserPlus className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                    <select
                      value={selectedProfileId}
                      onChange={(e) => setSelectedProfileId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    >
                      {unclaimed.length === 0 ? (
                        <option value="">All 14 profiles are already claimed</option>
                      ) : (
                        unclaimed.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.full_name} — {u.specialization}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Email address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@acropolis.in"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {authTab !== 'reset' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <KeyRound className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label="Toggle password visibility"
                      className="absolute top-2.5 right-3 rounded p-0.5 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || (authTab === 'register' && unclaimed.length === 0)}
                className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {busy
                  ? 'Please wait...'
                  : authTab === 'login'
                    ? 'Sign In'
                    : authTab === 'register'
                      ? 'Create Account & Link Profile'
                      : 'Send Reset Email'}
              </button>
            </form>
          </div>
        ) : (
          <div className="w-full max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <strong>Local Demo Mode:</strong> Select any of the 14 profiles below to
              preview role-based views.
            </div>

            <div>
              <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Project Leadership
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {leads.map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => selectDemoUser(lead)}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-left hover:border-blue-400 hover:bg-blue-50/40"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                      {lead.avatar_initials}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{lead.full_name}</p>
                      <p className="text-xs text-slate-500">{lead.specialization}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <User className="h-4 w-4 text-slate-500" />
                Technical Team Members
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {members.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => selectDemoUser(member)}
                    className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-left hover:border-blue-400 hover:bg-slate-50"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-white">
                      {member.avatar_initials}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {member.full_name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {member.specialization}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
