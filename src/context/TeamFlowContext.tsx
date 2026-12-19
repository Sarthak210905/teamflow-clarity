import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  addTaskComment,
  createBlocker,
  createDocumentRecord,
  createTask,
  deleteTask,
  fetchAllData,
  loadLocalState,
  markAllNotificationsRead,
  markNotificationRead,
  resetLocalState,
  reviewTaskSubmission,
  submitDailyUpdate,
  submitTaskDeliverable,
  updateBlockerStatus,
  updateDocumentRecord,
  updateMemberTaskStatus,
  updateProfileRecord,
  updateProjectSettings,
  updateTaskDetails,
  updateTeamMembership,
  type CreateTaskInput,
} from '../services/teamflowStore';
import type {
  Blocker,
  BlockerResolutionStatus,
  DailyUpdate,
  DocumentRecord,
  Profile,
  ProjectSettings,
  ReviewDecision,
  TaskStatus,
  TeamFlowState,
  UserRole,
} from '../types/teamflow';

const DEMO_USER_KEY = 'teamflow_clarity_demo_user_v2';

interface TeamFlowContextValue {
  state: TeamFlowState;
  currentUser: Profile | null;
  loading: boolean;
  error: string;
  toast: string;
  isDemoMode: boolean;
  clearError: () => void;
  clearToast: () => void;
  refreshData: () => Promise<void>;
  selectDemoUser: (profile: Profile) => void;
  signOut: () => Promise<void>;
  resetDemo: () => void;
  actions: {
    createTask: (input: CreateTaskInput) => Promise<void>;
    updateTask: (
      taskId: string,
      input: Partial<CreateTaskInput> & { status?: TaskStatus; reopen_reason?: string | null }
    ) => Promise<void>;
    deleteTask: (taskId: string) => Promise<void>;
    updateMemberStatus: (
      taskId: string,
      status: Extract<TaskStatus, 'Not Started' | 'In Progress' | 'Blocked'>
    ) => Promise<void>;
    submitDeliverable: (
      taskId: string,
      submissionText: string,
      attachmentUrl: string
    ) => Promise<void>;
    reviewTask: (
      taskId: string,
      decision: Extract<ReviewDecision, 'Approved' | 'Revision Required' | 'Rejected' | 'Recommended'>,
      comments: string
    ) => Promise<void>;
    addComment: (taskId: string, comment: string) => Promise<void>;
    submitDailyUpdate: (payload: Omit<DailyUpdate, 'id' | 'created_at'>) => Promise<void>;
    createBlocker: (
      payload: Omit<Blocker, 'id' | 'created_at' | 'reported_by' | 'resolution_status' | 'resolution_notes'>
    ) => Promise<void>;
    updateBlocker: (
      blockerId: string,
      status: BlockerResolutionStatus,
      notes: string,
      assignedResolver: string | null
    ) => Promise<void>;
    createDocument: (payload: Omit<DocumentRecord, 'id' | 'created_at'>) => Promise<void>;
    updateDocument: (docId: string, patch: Partial<DocumentRecord>) => Promise<void>;
    updateSettings: (settings: Partial<ProjectSettings>) => Promise<void>;
    updateProfile: (
      targetId: string,
      patch: { full_name?: string; specialization?: string; role?: UserRole; email?: string | null }
    ) => Promise<void>;
    updateTeamMembers: (teamId: string, memberIds: string[]) => Promise<void>;
    markNotifRead: (id: string) => Promise<void>;
    markAllNotifsRead: () => Promise<void>;
  };
}

const TeamFlowContext = createContext<TeamFlowContextValue | null>(null);

export function TeamFlowProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TeamFlowState>(() => loadLocalState());
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const refreshData = useCallback(async () => {
    try {
      if (isSupabaseConfigured && supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setCurrentUser(null);
          return;
        }

        let data = await fetchAllData();
        let match =
          data.profiles.find((p) => p.auth_user_id === user.id) ??
          data.profiles.find((p) => p.email === user.email) ??
          null;

        if (!match) {
          const claimedId = user.user_metadata?.claimed_profile_id as
            | string
            | undefined;
          if (claimedId) {
            await supabase.rpc('claim_profile', { p_profile_id: claimedId });
          } else {
            await supabase.rpc('auto_link_profile_by_email');
          }
          data = await fetchAllData();
          match =
            data.profiles.find((p) => p.auth_user_id === user.id) ??
            data.profiles.find((p) => p.email === user.email) ??
            null;
        }

        setState(data);
        if (!match) {
          setError(
            `Signed in as ${user.email ?? 'user'}, but no TeamFlow profile is linked to this account yet. Select your name below to link it.`
          );
        }
        setCurrentUser(match);
      } else {
        const data = await fetchAllData();
        setState(data);
        const savedId = localStorage.getItem(DEMO_USER_KEY);
        if (savedId) {
          setCurrentUser(data.profiles.find((p) => p.id === savedId) ?? null);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load TeamFlow data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const selectDemoUser = (profile: Profile) => {
    localStorage.setItem(DEMO_USER_KEY, profile.id);
    setCurrentUser(profile);
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // Ignore remote session revocation errors and clear local session
      }
    } else {
      localStorage.removeItem(DEMO_USER_KEY);
    }
    setCurrentUser(null);
    setError('');
  };

  const resetDemo = () => {
    const fresh = resetLocalState();
    setState(fresh);
    if (currentUser) {
      setCurrentUser(fresh.profiles.find((p) => p.id === currentUser.id) ?? null);
    }
  };

  const runAction = async (
    fn: (actor: Profile) => Promise<TeamFlowState>,
    successMsg?: string
  ) => {
    if (!currentUser) throw new Error('You must be signed in.');
    setError('');
    try {
      const next = await fn(currentUser);
      setState(next);
      const updatedSelf = next.profiles.find((p) => p.id === currentUser.id);
      if (updatedSelf) setCurrentUser(updatedSelf);
      if (successMsg) {
        setToast(successMsg);
        window.setTimeout(() => setToast((cur) => (cur === successMsg ? '' : cur)), 3500);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Action failed.';
      setError(msg);
      throw err;
    }
  };

  return (
    <TeamFlowContext.Provider
      value={{
        state,
        currentUser,
        loading,
        error,
        toast,
        isDemoMode: !isSupabaseConfigured,
        clearError: () => setError(''),
        clearToast: () => setToast(''),
        refreshData,
        selectDemoUser,
        signOut,
        resetDemo,
        actions: {
          createTask: (input) =>
            runAction((actor) => createTask(actor, input, state), 'Task created.'),
          updateTask: (taskId, input) =>
            runAction((actor) => updateTaskDetails(actor, taskId, input, state), 'Task updated.'),
          deleteTask: (taskId) =>
            runAction((actor) => deleteTask(actor, taskId, state), 'Task deleted.'),
          updateMemberStatus: (taskId, status) =>
            runAction(
              (actor) => updateMemberTaskStatus(actor, taskId, status, state),
              `Status updated to ${status}.`
            ),
          submitDeliverable: (taskId, text, url) =>
            runAction(
              (actor) => submitTaskDeliverable(actor, taskId, text, url, state),
              'Deliverable submitted for review.'
            ),
          reviewTask: (taskId, decision, comments) =>
            runAction(
              (actor) => reviewTaskSubmission(actor, taskId, decision, comments, state),
              `Review recorded: ${decision}.`
            ),
          addComment: (taskId, comment) =>
            runAction((actor) => addTaskComment(actor, taskId, comment, state), 'Comment posted.'),
          submitDailyUpdate: (payload) =>
            runAction(
              (actor) => submitDailyUpdate(actor, payload, state),
              'Daily progress saved.'
            ),
          createBlocker: (payload) =>
            runAction((actor) => createBlocker(actor, payload, state), 'Blocker reported.'),
          updateBlocker: (id, status, notes, resolver) =>
            runAction(
              (actor) => updateBlockerStatus(actor, id, status, notes, resolver, state),
              `Blocker marked ${status}.`
            ),
          createDocument: (payload) =>
            runAction((actor) => createDocumentRecord(actor, payload, state), 'Document logged.'),
          updateDocument: (id, patch) =>
            runAction((actor) => updateDocumentRecord(actor, id, patch, state), 'Document updated.'),
          updateSettings: (settings) =>
            runAction(
              (actor) => updateProjectSettings(actor, settings, state),
              'Project settings saved.'
            ),
          updateProfile: (targetId, patch) =>
            runAction((actor) => updateProfileRecord(actor, targetId, patch, state), 'Profile updated.'),
          updateTeamMembers: (teamId, memberIds) =>
            runAction(
              (actor) => updateTeamMembership(actor, teamId, memberIds, state),
              'Team membership updated.'
            ),
          markNotifRead: (id) => runAction(() => markNotificationRead(id, state)),
          markAllNotifsRead: () =>
            runAction((actor) => markAllNotificationsRead(actor.id, state)),
        },
      }}
    >
      {children}
    </TeamFlowContext.Provider>
  );
}

export function useTeamFlow() {
  const ctx = useContext(TeamFlowContext);
  if (!ctx) throw new Error('useTeamFlow must be used inside TeamFlowProvider');
  return ctx;
}
