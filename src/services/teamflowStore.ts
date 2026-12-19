import { INITIAL_DEMO_STATE } from '../data/projectSeed';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  ActivityLog,
  Blocker,
  BlockerResolutionStatus,
  DailyUpdate,
  DocumentRecord,
  Notification,
  Profile,
  ProjectSettings,
  ReviewDecision,
  Task,
  TaskPriority,
  TaskStatus,
  TeamFlowState,
  UserRole,
} from '../types/teamflow';

const STORAGE_KEY = 'teamflow_clarity_state_v2';

export function isAdmin(profile: Profile | null): boolean {
  return profile?.role === 'admin';
}

export function loadLocalState(): TeamFlowState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DEMO_STATE));
      return structuredClone(INITIAL_DEMO_STATE);
    }
    return JSON.parse(raw) as TeamFlowState;
  } catch {
    return structuredClone(INITIAL_DEMO_STATE);
  }
}

export function saveLocalState(state: TeamFlowState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetLocalState(): TeamFlowState {
  const fresh = structuredClone(INITIAL_DEMO_STATE);
  saveLocalState(fresh);
  return fresh;
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function appendActivity(
  state: TeamFlowState,
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  details: string
): ActivityLog[] {
  const entry: ActivityLog = {
    id: makeId('act'),
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
    created_at: new Date().toISOString(),
  };
  return [entry, ...state.activityLogs];
}

function appendNotifications(
  state: TeamFlowState,
  userIds: string[],
  type: string,
  title: string,
  message: string,
  linkPath: string,
  relatedTaskId: string | null
): Notification[] {
  const now = new Date().toISOString();
  const uniqueIds = Array.from(new Set(userIds));
  const created: Notification[] = uniqueIds.map((uid) => ({
    id: makeId('notif'),
    user_id: uid,
    type,
    title,
    message,
    link_path: linkPath,
    related_task_id: relatedTaskId,
    is_read: false,
    created_at: now,
  }));
  return [...created, ...state.notifications];
}

export async function fetchAllData(): Promise<TeamFlowState> {
  if (!isSupabaseConfigured || !supabase) {
    return loadLocalState();
  }

  const [
    profilesRes,
    teamsRes,
    teamMembersRes,
    settingsRes,
    phasesRes,
    milestonesRes,
    tasksRes,
    assigneesRes,
    depsRes,
    commentsRes,
    submissionsRes,
    updatesRes,
    blockersRes,
    notifsRes,
    docsRes,
    reviewsRes,
    logsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').order('full_name'),
    supabase.from('teams').select('*').order('name'),
    supabase.from('team_members').select('*'),
    supabase.from('project_settings').select('*').limit(1).maybeSingle(),
    supabase.from('project_phases').select('*').order('order_index'),
    supabase.from('milestones').select('*').order('start_day_offset'),
    supabase.from('tasks').select('*').order('due_day_offset'),
    supabase.from('task_assignees').select('*'),
    supabase.from('task_dependencies').select('*'),
    supabase.from('task_comments').select('*').order('created_at', { ascending: false }),
    supabase.from('task_submissions').select('*').order('submitted_at', { ascending: false }),
    supabase.from('daily_updates').select('*').order('update_date', { ascending: false }),
    supabase.from('blockers').select('*').order('created_at', { ascending: false }),
    supabase.from('notifications').select('*').order('created_at', { ascending: false }),
    supabase.from('document_records').select('*').order('created_at', { ascending: false }),
    supabase.from('review_history').select('*').order('created_at', { ascending: false }),
    supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(100),
  ]);

  if (profilesRes.error) throw profilesRes.error;
  if (teamsRes.error) throw teamsRes.error;
  if (tasksRes.error) throw tasksRes.error;

  return {
    profiles: (profilesRes.data ?? []) as Profile[],
    teams: (teamsRes.data ?? []) as TeamFlowState['teams'],
    teamMembers: (teamMembersRes.data ?? []) as TeamFlowState['teamMembers'],
    projectSettings: (settingsRes.data ?? INITIAL_DEMO_STATE.projectSettings) as ProjectSettings,
    projectPhases: (phasesRes.data ?? []) as TeamFlowState['projectPhases'],
    milestones: (milestonesRes.data ?? []) as TeamFlowState['milestones'],
    tasks: (tasksRes.data ?? []) as Task[],
    taskAssignees: (assigneesRes.data ?? []) as TeamFlowState['taskAssignees'],
    taskDependencies: (depsRes.data ?? []) as TeamFlowState['taskDependencies'],
    taskComments: (commentsRes.data ?? []) as TeamFlowState['taskComments'],
    taskSubmissions: (submissionsRes.data ?? []) as TeamFlowState['taskSubmissions'],
    dailyUpdates: (updatesRes.data ?? []) as DailyUpdate[],
    blockers: (blockersRes.data ?? []) as Blocker[],
    notifications: (notifsRes.data ?? []) as Notification[],
    documentRecords: (docsRes.data ?? []) as DocumentRecord[],
    reviewHistory: (reviewsRes.data ?? []) as TeamFlowState['reviewHistory'],
    activityLogs: (logsRes.data ?? []) as ActivityLog[],
  };
}

export interface CreateTaskInput {
  title: string;
  description: string;
  deliverable: string;
  definition_of_done: string[];
  team_id: string;
  priority: TaskPriority;
  start_day_offset: number;
  due_day_offset: number;
  start_date: string | null;
  due_date: string | null;
  milestone_id: string | null;
  reviewer_id: string | null;
  reference_links: string;
  assigneeIds: string[];
  dependencyIds: string[];
}

export async function createTask(
  actor: Profile,
  input: CreateTaskInput,
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!isAdmin(actor)) {
    throw new Error('Only Project Leadership can create tasks.');
  }
  if (input.assigneeIds.length === 0) {
    throw new Error('Every task must have at least one assigned owner.');
  }

  const now = new Date().toISOString();
  const taskId = makeId('task');
  const newTask: Task = {
    id: taskId,
    title: input.title.trim(),
    description: input.description.trim(),
    deliverable: input.deliverable.trim(),
    definition_of_done: input.definition_of_done,
    team_id: input.team_id,
    priority: input.priority,
    status: 'Not Started',
    start_day_offset: input.start_day_offset,
    due_day_offset: input.due_day_offset,
    start_date: input.start_date,
    due_date: input.due_date,
    milestone_id: input.milestone_id,
    reviewer_id: input.reviewer_id,
    reference_links: input.reference_links.trim(),
    reopen_reason: null,
    created_by: actor.id,
    created_at: now,
    updated_at: now,
  };

  if (!isSupabaseConfigured || !supabase) {
    const newAssignees = input.assigneeIds.map((uid) => ({
      id: makeId('ta'),
      task_id: taskId,
      user_id: uid,
      assigned_at: now,
    }));
    const newDeps = input.dependencyIds.map((depId) => ({
      id: makeId('td'),
      task_id: taskId,
      depends_on_task_id: depId,
    }));

    const next: TeamFlowState = {
      ...state,
      tasks: [newTask, ...state.tasks],
      taskAssignees: [...state.taskAssignees, ...newAssignees],
      taskDependencies: [...state.taskDependencies, ...newDeps],
      notifications: appendNotifications(
        state,
        input.assigneeIds,
        'task_assigned',
        'New task assigned',
        `${actor.full_name} assigned you: ${newTask.title}`,
        '/my-tasks',
        taskId
      ),
      activityLogs: appendActivity(
        state,
        actor.id,
        'created_task',
        'task',
        taskId,
        `Created task "${newTask.title}"`
      ),
    };
    saveLocalState(next);
    return next;
  }

  const { data: inserted, error } = await supabase
    .from('tasks')
    .insert({
      title: newTask.title,
      description: newTask.description,
      deliverable: newTask.deliverable,
      definition_of_done: newTask.definition_of_done,
      team_id: newTask.team_id,
      priority: newTask.priority,
      status: 'Not Started',
      start_day_offset: newTask.start_day_offset,
      due_day_offset: newTask.due_day_offset,
      start_date: newTask.start_date,
      due_date: newTask.due_date,
      milestone_id: newTask.milestone_id,
      reviewer_id: newTask.reviewer_id,
      reference_links: newTask.reference_links,
      created_by: actor.id,
    })
    .select('id')
    .single();
  if (error) throw error;

  const createdId = inserted.id as string;
  await supabase.from('task_assignees').insert(
    input.assigneeIds.map((user_id) => ({ task_id: createdId, user_id }))
  );
  if (input.dependencyIds.length > 0) {
    await supabase.from('task_dependencies').insert(
      input.dependencyIds.map((depends_on_task_id) => ({
        task_id: createdId,
        depends_on_task_id,
      }))
    );
  }
  await supabase.from('activity_logs').insert({
    actor_id: actor.id,
    action: 'created_task',
    entity_type: 'task',
    entity_id: createdId,
    details: `Created task "${newTask.title}"`,
  });
  return fetchAllData();
}

export async function updateTaskDetails(
  actor: Profile,
  taskId: string,
  input: Partial<CreateTaskInput> & { status?: TaskStatus; reopen_reason?: string | null },
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!isAdmin(actor)) {
    throw new Error('Only Project Leadership can edit task definitions or assignments.');
  }
  const existing = state.tasks.find((t) => t.id === taskId);
  if (!existing) throw new Error('Task not found.');

  if (existing.status === 'Approved' && input.status && input.status !== 'Approved') {
    if (!input.reopen_reason?.trim()) {
      throw new Error('Reopening an approved task requires a recorded reason.');
    }
  }

  const now = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    const updatedTask: Task = {
      ...existing,
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.deliverable !== undefined ? { deliverable: input.deliverable.trim() } : {}),
      ...(input.definition_of_done !== undefined
        ? { definition_of_done: input.definition_of_done }
        : {}),
      ...(input.team_id !== undefined ? { team_id: input.team_id } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.start_day_offset !== undefined ? { start_day_offset: input.start_day_offset } : {}),
      ...(input.due_day_offset !== undefined ? { due_day_offset: input.due_day_offset } : {}),
      ...(input.start_date !== undefined ? { start_date: input.start_date } : {}),
      ...(input.due_date !== undefined ? { due_date: input.due_date } : {}),
      ...(input.milestone_id !== undefined ? { milestone_id: input.milestone_id } : {}),
      ...(input.reviewer_id !== undefined ? { reviewer_id: input.reviewer_id } : {}),
      ...(input.reference_links !== undefined ? { reference_links: input.reference_links } : {}),
      ...(input.reopen_reason !== undefined ? { reopen_reason: input.reopen_reason } : {}),
      updated_at: now,
    };

    const nextAssignees = input.assigneeIds
      ? [
          ...state.taskAssignees.filter((a) => a.task_id !== taskId),
          ...input.assigneeIds.map((uid) => ({
            id: makeId('ta'),
            task_id: taskId,
            user_id: uid,
            assigned_at: now,
          })),
        ]
      : state.taskAssignees;

    const nextDeps = input.dependencyIds
      ? [
          ...state.taskDependencies.filter((d) => d.task_id !== taskId),
          ...input.dependencyIds.map((depId) => ({
            id: makeId('td'),
            task_id: taskId,
            depends_on_task_id: depId,
          })),
        ]
      : state.taskDependencies;

    const nextReviews =
      existing.status === 'Approved' && input.status && input.status !== 'Approved'
        ? [
            {
              id: makeId('rev'),
              task_id: taskId,
              reviewer_id: actor.id,
              decision: 'Reopened' as ReviewDecision,
              comments: input.reopen_reason ?? 'Reopened by lead',
              created_at: now,
            },
            ...state.reviewHistory,
          ]
        : state.reviewHistory;

    const next: TeamFlowState = {
      ...state,
      tasks: state.tasks.map((t) => (t.id === taskId ? updatedTask : t)),
      taskAssignees: nextAssignees,
      taskDependencies: nextDeps,
      reviewHistory: nextReviews,
      activityLogs: appendActivity(
        state,
        actor.id,
        'updated_task',
        'task',
        taskId,
        `Updated task "${updatedTask.title}"`
      ),
    };
    saveLocalState(next);
    return next;
  }

  const { error } = await supabase
    .from('tasks')
    .update({
      title: input.title ?? existing.title,
      description: input.description ?? existing.description,
      deliverable: input.deliverable ?? existing.deliverable,
      definition_of_done: input.definition_of_done ?? existing.definition_of_done,
      team_id: input.team_id ?? existing.team_id,
      priority: input.priority ?? existing.priority,
      status: input.status ?? existing.status,
      start_date: input.start_date !== undefined ? input.start_date : existing.start_date,
      due_date: input.due_date !== undefined ? input.due_date : existing.due_date,
      milestone_id: input.milestone_id !== undefined ? input.milestone_id : existing.milestone_id,
      reviewer_id: input.reviewer_id !== undefined ? input.reviewer_id : existing.reviewer_id,
      reference_links: input.reference_links ?? existing.reference_links,
      reopen_reason: input.reopen_reason ?? existing.reopen_reason,
    })
    .eq('id', taskId);
  if (error) throw error;

  if (input.assigneeIds) {
    await supabase.from('task_assignees').delete().eq('task_id', taskId);
    await supabase.from('task_assignees').insert(
      input.assigneeIds.map((user_id) => ({ task_id: taskId, user_id }))
    );
  }
  return fetchAllData();
}

export async function deleteTask(
  actor: Profile,
  taskId: string,
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!isAdmin(actor)) {
    throw new Error('Only Project Leadership can delete tasks.');
  }
  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      tasks: state.tasks.filter((t) => t.id !== taskId),
      taskAssignees: state.taskAssignees.filter((a) => a.task_id !== taskId),
      taskDependencies: state.taskDependencies.filter(
        (d) => d.task_id !== taskId && d.depends_on_task_id !== taskId
      ),
      activityLogs: appendActivity(state, actor.id, 'deleted_task', 'task', taskId, 'Deleted task'),
    };
    saveLocalState(next);
    return next;
  }
  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) throw error;
  return fetchAllData();
}

export async function updateMemberTaskStatus(
  actor: Profile,
  taskId: string,
  nextStatus: Extract<TaskStatus, 'Not Started' | 'In Progress' | 'Blocked'>,
  state: TeamFlowState
): Promise<TeamFlowState> {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) throw new Error('Task not found.');

  const isAssigned = state.taskAssignees.some(
    (a) => a.task_id === taskId && a.user_id === actor.id
  );
  if (!isAdmin(actor) && !isAssigned) {
    throw new Error('You can only update tasks assigned to you.');
  }
  if (task.status === 'Approved' && !isAdmin(actor)) {
    throw new Error('Approved tasks cannot be changed by members. Ask leadership to reopen.');
  }

  const now = new Date().toISOString();
  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      tasks: state.tasks.map((t) =>
        t.id === taskId ? { ...t, status: nextStatus, updated_at: now } : t
      ),
      activityLogs: appendActivity(
        state,
        actor.id,
        'status_changed',
        'task',
        taskId,
        `Changed status of "${task.title}" to ${nextStatus}`
      ),
    };
    saveLocalState(next);
    return next;
  }

  const { error } = await supabase
    .from('tasks')
    .update({ status: nextStatus })
    .eq('id', taskId);
  if (error) throw error;
  return fetchAllData();
}

export async function submitTaskDeliverable(
  actor: Profile,
  taskId: string,
  submissionText: string,
  attachmentUrl: string,
  state: TeamFlowState
): Promise<TeamFlowState> {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) throw new Error('Task not found.');

  const isAssigned = state.taskAssignees.some(
    (a) => a.task_id === taskId && a.user_id === actor.id
  );
  if (!isAdmin(actor) && !isAssigned) {
    throw new Error('Only assigned members can submit deliverables for this task.');
  }
  if (!submissionText.trim() && !attachmentUrl.trim()) {
    throw new Error('A deliverable link or submission note is required before submitting for review.');
  }

  const existingSubs = state.taskSubmissions.filter((s) => s.task_id === taskId);
  const revisionNumber = existingSubs.length + 1;
  const now = new Date().toISOString();
  const leadIds = state.profiles.filter((p) => p.role === 'admin').map((p) => p.id);
  const notifyIds = task.reviewer_id ? [...leadIds, task.reviewer_id] : leadIds;

  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      tasks: state.tasks.map((t) =>
        t.id === taskId ? { ...t, status: 'Submitted for Review', updated_at: now } : t
      ),
      taskSubmissions: [
        {
          id: makeId('sub'),
          task_id: taskId,
          submitted_by: actor.id,
          submission_text: submissionText.trim(),
          attachment_url: attachmentUrl.trim(),
          submitted_at: now,
          revision_number: revisionNumber,
        },
        ...state.taskSubmissions,
      ],
      notifications: appendNotifications(
        state,
        notifyIds,
        'submission_received',
        'Submission received',
        `${actor.full_name} submitted "${task.title}" (Rev #${revisionNumber})`,
        '/reviews',
        taskId
      ),
      activityLogs: appendActivity(
        state,
        actor.id,
        'submitted_task',
        'task',
        taskId,
        `Submitted "${task.title}" (Revision #${revisionNumber})`
      ),
    };
    saveLocalState(next);
    return next;
  }

  await supabase.from('task_submissions').insert({
    task_id: taskId,
    submitted_by: actor.id,
    submission_text: submissionText.trim(),
    attachment_url: attachmentUrl.trim(),
    revision_number: revisionNumber,
  });
  await supabase
    .from('tasks')
    .update({ status: 'Submitted for Review' })
    .eq('id', taskId);
  return fetchAllData();
}

export async function reviewTaskSubmission(
  actor: Profile,
  taskId: string,
  decision: Extract<ReviewDecision, 'Approved' | 'Revision Required' | 'Rejected' | 'Recommended'>,
  comments: string,
  state: TeamFlowState
): Promise<TeamFlowState> {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) throw new Error('Task not found.');

  const isAssignedToTask = state.taskAssignees.some(
    (a) => a.task_id === taskId && a.user_id === actor.id
  );
  if (isAssignedToTask && !isAdmin(actor)) {
    throw new Error('Members cannot approve or review their own tasks.');
  }

  const isDesignatedReviewer = task.reviewer_id === actor.id;
  if (!isAdmin(actor) && !isDesignatedReviewer) {
    throw new Error('Only Project Leadership or the designated reviewer can review this task.');
  }
  if (decision === 'Approved' && !isAdmin(actor)) {
    throw new Error('Only authorized Project Leadership can give final approval.');
  }
  if (
    (decision === 'Revision Required' || decision === 'Rejected') &&
    !comments.trim()
  ) {
    throw new Error('Please provide review comments explaining the revision or rejection.');
  }

  const nextStatus: TaskStatus =
    decision === 'Approved'
      ? 'Approved'
      : decision === 'Recommended'
        ? 'Submitted for Review'
        : 'Revision Required';

  const now = new Date().toISOString();
  const assigneeIds = state.taskAssignees
    .filter((a) => a.task_id === taskId)
    .map((a) => a.user_id);

  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      tasks: state.tasks.map((t) =>
        t.id === taskId ? { ...t, status: nextStatus, updated_at: now } : t
      ),
      reviewHistory: [
        {
          id: makeId('rev'),
          task_id: taskId,
          reviewer_id: actor.id,
          decision,
          comments: comments.trim() || `${decision} by ${actor.full_name}`,
          created_at: now,
        },
        ...state.reviewHistory,
      ],
      notifications: appendNotifications(
        state,
        assigneeIds,
        decision === 'Approved' ? 'task_approved' : 'revision_requested',
        decision === 'Approved' ? 'Task approved' : `Review update: ${decision}`,
        `${actor.full_name} marked "${task.title}" as ${decision}.`,
        '/my-tasks',
        taskId
      ),
      activityLogs: appendActivity(
        state,
        actor.id,
        `review_${decision.toLowerCase().replaceAll(' ', '_')}`,
        'task',
        taskId,
        `${decision} "${task.title}"`
      ),
    };
    saveLocalState(next);
    return next;
  }

  await supabase.from('review_history').insert({
    task_id: taskId,
    reviewer_id: actor.id,
    decision,
    comments: comments.trim() || `${decision} by ${actor.full_name}`,
  });
  await supabase.from('tasks').update({ status: nextStatus }).eq('id', taskId);
  return fetchAllData();
}

export async function addTaskComment(
  actor: Profile,
  taskId: string,
  comment: string,
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!comment.trim()) throw new Error('Comment cannot be empty.');
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) throw new Error('Task not found.');
  const now = new Date().toISOString();
  const assigneeIds = state.taskAssignees
    .filter((a) => a.task_id === taskId && a.user_id !== actor.id)
    .map((a) => a.user_id);

  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      taskComments: [
        {
          id: makeId('cmt'),
          task_id: taskId,
          author_id: actor.id,
          comment: comment.trim(),
          created_at: now,
        },
        ...state.taskComments,
      ],
      notifications: appendNotifications(
        state,
        assigneeIds,
        'new_comment',
        'New task comment',
        `${actor.full_name} commented on "${task.title}"`,
        '/my-tasks',
        taskId
      ),
      activityLogs: appendActivity(
        state,
        actor.id,
        'added_comment',
        'task',
        taskId,
        `Commented on "${task.title}"`
      ),
    };
    saveLocalState(next);
    return next;
  }

  await supabase.from('task_comments').insert({
    task_id: taskId,
    author_id: actor.id,
    comment: comment.trim(),
  });
  return fetchAllData();
}

export async function submitDailyUpdate(
  actor: Profile,
  payload: Omit<DailyUpdate, 'id' | 'created_at'>,
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!isAdmin(actor) && payload.user_id !== actor.id) {
    throw new Error('Members can only submit their own daily updates.');
  }
  const now = new Date().toISOString();
  if (!isSupabaseConfigured || !supabase) {
    const existingIdx = state.dailyUpdates.findIndex(
      (u) => u.user_id === payload.user_id && u.update_date === payload.update_date
    );
    const nextUpdates =
      existingIdx >= 0
        ? state.dailyUpdates.map((u, i) => (i === existingIdx ? { ...u, ...payload } : u))
        : [{ ...payload, id: makeId('du'), created_at: now }, ...state.dailyUpdates];
    const next: TeamFlowState = {
      ...state,
      dailyUpdates: nextUpdates,
      activityLogs: appendActivity(
        state,
        actor.id,
        'daily_update',
        'daily_update',
        payload.update_date,
        `Submitted daily update for ${payload.update_date}`
      ),
    };
    saveLocalState(next);
    return next;
  }

  const { error } = await supabase
    .from('daily_updates')
    .upsert(payload, { onConflict: 'user_id,update_date' });
  if (error) throw error;
  return fetchAllData();
}

export async function createBlocker(
  actor: Profile,
  payload: Omit<Blocker, 'id' | 'created_at' | 'reported_by' | 'resolution_status' | 'resolution_notes'>,
  state: TeamFlowState
): Promise<TeamFlowState> {
  const now = new Date().toISOString();
  const blockerId = makeId('blk');
  const leadIds = state.profiles.filter((p) => p.role === 'admin').map((p) => p.id);
  const notifyIds = payload.assigned_resolver
    ? [...leadIds, payload.assigned_resolver]
    : leadIds;

  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      blockers: [
        {
          ...payload,
          id: blockerId,
          reported_by: actor.id,
          resolution_status: 'Open',
          resolution_notes: '',
          created_at: now,
        },
        ...state.blockers,
      ],
      notifications: appendNotifications(
        state,
        notifyIds,
        'blocker_assigned',
        `Blocker reported (${payload.severity})`,
        `${actor.full_name} reported: ${payload.title}`,
        '/blockers',
        payload.related_task_id
      ),
      activityLogs: appendActivity(
        state,
        actor.id,
        'reported_blocker',
        'blocker',
        blockerId,
        `Reported ${payload.severity} blocker "${payload.title}"`
      ),
    };
    saveLocalState(next);
    return next;
  }

  await supabase.from('blockers').insert({
    ...payload,
    reported_by: actor.id,
  });
  return fetchAllData();
}

export async function updateBlockerStatus(
  actor: Profile,
  blockerId: string,
  status: BlockerResolutionStatus,
  notes: string,
  assignedResolver: string | null,
  state: TeamFlowState
): Promise<TeamFlowState> {
  const existing = state.blockers.find((b) => b.id === blockerId);
  if (!existing) throw new Error('Blocker not found.');
  if (!isAdmin(actor) && existing.assigned_resolver !== actor.id) {
    throw new Error('Only Project Leadership or the assigned resolver can update this blocker.');
  }

  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      blockers: state.blockers.map((b) =>
        b.id === blockerId
          ? {
              ...b,
              resolution_status: status,
              resolution_notes: notes,
              assigned_resolver: assignedResolver,
            }
          : b
      ),
      activityLogs: appendActivity(
        state,
        actor.id,
        'updated_blocker',
        'blocker',
        blockerId,
        `Updated blocker "${existing.title}" to ${status}`
      ),
    };
    saveLocalState(next);
    return next;
  }

  await supabase
    .from('blockers')
    .update({
      resolution_status: status,
      resolution_notes: notes,
      assigned_resolver: assignedResolver,
    })
    .eq('id', blockerId);
  return fetchAllData();
}

export async function createDocumentRecord(
  actor: Profile,
  payload: Omit<DocumentRecord, 'id' | 'created_at'>,
  state: TeamFlowState
): Promise<TeamFlowState> {
  const now = new Date().toISOString();
  const docId = makeId('doc');
  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      documentRecords: [{ ...payload, id: docId, created_at: now }, ...state.documentRecords],
      activityLogs: appendActivity(
        state,
        actor.id,
        'added_document',
        'document',
        docId,
        `Logged document ${payload.doc_code} (${payload.word_count} words)`
      ),
    };
    saveLocalState(next);
    return next;
  }

  const { error } = await supabase.from('document_records').insert(payload);
  if (error) throw error;
  return fetchAllData();
}

export async function updateDocumentRecord(
  actor: Profile,
  docId: string,
  patch: Partial<DocumentRecord>,
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      documentRecords: state.documentRecords.map((d) =>
        d.id === docId ? { ...d, ...patch } : d
      ),
      activityLogs: appendActivity(
        state,
        actor.id,
        'updated_document',
        'document',
        docId,
        `Updated document record ${docId}`
      ),
    };
    saveLocalState(next);
    return next;
  }

  const { error } = await supabase.from('document_records').update(patch).eq('id', docId);
  if (error) throw error;
  return fetchAllData();
}

export async function updateProjectSettings(
  actor: Profile,
  settings: Partial<ProjectSettings>,
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!isAdmin(actor)) {
    throw new Error('Only Project Leadership can modify project settings.');
  }
  const now = new Date().toISOString();
  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      projectSettings: { ...state.projectSettings, ...settings, updated_at: now },
      activityLogs: appendActivity(
        state,
        actor.id,
        'updated_settings',
        'settings',
        state.projectSettings.id,
        'Updated project settings'
      ),
    };
    saveLocalState(next);
    return next;
  }

  const { error } = await supabase
    .from('project_settings')
    .update({ ...settings, updated_at: now })
    .eq('id', state.projectSettings.id);
  if (error) throw error;
  return fetchAllData();
}

export async function updateProfileRecord(
  actor: Profile,
  targetId: string,
  patch: { full_name?: string; specialization?: string; role?: UserRole; email?: string | null },
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!isAdmin(actor) && actor.id !== targetId) {
    throw new Error('Members cannot edit another member profile.');
  }
  const sanitized = isAdmin(actor)
    ? patch
    : { full_name: patch.full_name, specialization: patch.specialization };

  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      profiles: state.profiles.map((p) =>
        p.id === targetId ? { ...p, ...sanitized } : p
      ),
    };
    saveLocalState(next);
    return next;
  }

  const { error } = await supabase.from('profiles').update(sanitized).eq('id', targetId);
  if (error) throw error;
  return fetchAllData();
}

export async function updateTeamMembership(
  actor: Profile,
  teamId: string,
  memberIds: string[],
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!isAdmin(actor)) {
    throw new Error('Only Project Leadership can edit team membership.');
  }
  if (!isSupabaseConfigured || !supabase) {
    const others = state.teamMembers.filter((tm) => tm.team_id !== teamId);
    const added = memberIds.map((uid) => {
      const prof = state.profiles.find((p) => p.id === uid);
      return {
        id: makeId('tm'),
        team_id: teamId,
        user_id: uid,
        role_in_team: prof?.specialization ?? 'Member',
      };
    });
    const next: TeamFlowState = {
      ...state,
      teamMembers: [...others, ...added],
      activityLogs: appendActivity(
        state,
        actor.id,
        'updated_team',
        'team',
        teamId,
        'Updated team membership'
      ),
    };
    saveLocalState(next);
    return next;
  }

  await supabase.from('team_members').delete().eq('team_id', teamId);
  if (memberIds.length > 0) {
    await supabase.from('team_members').insert(
      memberIds.map((user_id) => ({
        team_id: teamId,
        user_id,
        role_in_team: state.profiles.find((p) => p.id === user_id)?.specialization ?? 'Member',
      }))
    );
  }
  return fetchAllData();
}

export async function markNotificationRead(
  notificationId: string,
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      notifications: state.notifications.map((n) =>
        n.id === notificationId ? { ...n, is_read: true } : n
      ),
    };
    saveLocalState(next);
    return next;
  }
  await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId);
  return fetchAllData();
}

export async function markAllNotificationsRead(
  userId: string,
  state: TeamFlowState
): Promise<TeamFlowState> {
  if (!isSupabaseConfigured || !supabase) {
    const next: TeamFlowState = {
      ...state,
      notifications: state.notifications.map((n) =>
        n.user_id === userId ? { ...n, is_read: true } : n
      ),
    };
    saveLocalState(next);
    return next;
  }
  await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
  return fetchAllData();
}
