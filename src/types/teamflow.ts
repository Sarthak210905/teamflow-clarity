export type UserRole = 'admin' | 'member' | 'reviewer';

export type TaskStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Submitted for Review'
  | 'Revision Required'
  | 'Approved'
  | 'Blocked';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type ReviewDecision =
  | 'Approved'
  | 'Revision Required'
  | 'Rejected'
  | 'Recommended'
  | 'Reopened';

export type BlockerSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type BlockerResolutionStatus = 'Open' | 'In Progress' | 'Resolved';

export type DocumentStatus =
  | 'Collected'
  | 'Extracted'
  | 'Ready for Cleaning'
  | 'Cleaned'
  | 'De-identified'
  | 'Annotated'
  | 'Approved';

export type ConceptualFolder = 'raw' | 'text' | 'clean' | 'annotated' | 'logs';
export type SafetyCheckStatus = 'Pending' | 'Verified' | 'Critical Error';

export interface Profile {
  id: string;
  auth_user_id?: string | null;
  full_name: string;
  email: string | null;
  role: UserRole;
  specialization: string;
  avatar_url?: string | null;
  avatar_initials: string;
  created_at?: string;
}

export interface Team {
  id: string;
  name: string;
  description: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role_in_team: string;
}

export interface ProjectSettings {
  id: string;
  project_name: string;
  institution: string;
  industry_partner: string;
  start_date: string | null;
  end_date: string | null;
  timezone: string;
  working_days: string[];
  reminder_days: number;
  updated_at?: string;
}

export interface ProjectPhase {
  id: string;
  name: string;
  description: string;
  start_month: number;
  end_month: number;
  order_index: number;
}

export interface Milestone {
  id: string;
  phase_id: string;
  title: string;
  description: string;
  start_day_offset: number;
  end_day_offset: number;
  due_date: string | null;
  team_id: string | null;
  ethics_required: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  deliverable: string;
  definition_of_done: string[];
  team_id: string;
  priority: TaskPriority;
  status: TaskStatus;
  start_day_offset: number;
  due_day_offset: number;
  start_date: string | null;
  due_date: string | null;
  milestone_id: string | null;
  reviewer_id: string | null;
  reference_links: string;
  reopen_reason?: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskAssignee {
  id: string;
  task_id: string;
  user_id: string;
  assigned_at?: string;
}

export interface TaskDependency {
  id: string;
  task_id: string;
  depends_on_task_id: string;
}

export interface TaskComment {
  id: string;
  task_id: string;
  author_id: string;
  comment: string;
  created_at: string;
}

export interface TaskSubmission {
  id: string;
  task_id: string;
  submitted_by: string;
  submission_text: string;
  attachment_url: string;
  submitted_at: string;
  revision_number: number;
}

export interface DailyUpdate {
  id: string;
  user_id: string;
  update_date: string;
  completed_today: string;
  next_steps: string;
  is_blocked: boolean;
  blocker_description: string;
  needs_leadership_help: boolean;
  created_at: string;
}

export interface Blocker {
  id: string;
  title: string;
  description: string;
  reported_by: string;
  related_task_id: string | null;
  severity: BlockerSeverity;
  date_reported: string;
  assigned_resolver: string | null;
  resolution_status: BlockerResolutionStatus;
  resolution_notes: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link_path: string;
  related_task_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface DocumentRecord {
  id: string;
  doc_code: string;
  title: string;
  source_org: string;
  source_url: string;
  publication_date: string | null;
  document_type: string;
  extracted_section: string;
  word_count: number;
  is_synthetic: boolean;
  reuse_permission_note: string;
  collected_by: string | null;
  checked_by: string | null;
  status: DocumentStatus;
  folder: ConceptualFolder;
  safety_check_status: SafetyCheckStatus;
  safety_notes: string;
  created_at: string;
}

export interface ReviewHistory {
  id: string;
  task_id: string;
  reviewer_id: string;
  decision: ReviewDecision;
  comments: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  created_at: string;
}

export interface TeamFlowState {
  profiles: Profile[];
  teams: Team[];
  teamMembers: TeamMember[];
  projectSettings: ProjectSettings;
  projectPhases: ProjectPhase[];
  milestones: Milestone[];
  tasks: Task[];
  taskAssignees: TaskAssignee[];
  taskDependencies: TaskDependency[];
  taskComments: TaskComment[];
  taskSubmissions: TaskSubmission[];
  dailyUpdates: DailyUpdate[];
  blockers: Blocker[];
  notifications: Notification[];
  documentRecords: DocumentRecord[];
  reviewHistory: ReviewHistory[];
  activityLogs: ActivityLog[];
}
