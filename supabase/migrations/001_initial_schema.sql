-- TeamFlow Normalized PostgreSQL Schema (17 Tables)
-- Project: Clarity Under Pressure — Co-Designing Plain-Language Tools for Engineering Incident Communication

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null,
  email text unique, -- Nullable until member is invited via Supabase Auth
  role text not null check (role in ('admin', 'member', 'reviewer')) default 'member',
  specialization text not null default '',
  avatar_url text,
  avatar_initials text not null,
  created_at timestamptz not null default now()
);

-- 2. Teams
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

-- 3. Team Members
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_in_team text not null default '',
  joined_at timestamptz not null default now(),
  unique (team_id, user_id)
);

-- 4. Project Settings
create table if not exists public.project_settings (
  id uuid primary key default gen_random_uuid(),
  project_name text not null,
  institution text not null,
  industry_partner text not null,
  start_date date, -- Null until leadership sets official kickoff date
  end_date date,
  timezone text not null default 'Asia/Kolkata',
  working_days text[] not null default array['Mon','Tue','Wed','Thu','Fri','Sat'],
  reminder_days integer not null default 2,
  updated_at timestamptz not null default now()
);

-- 5. Project Phases (12-Month Roadmap)
create table if not exists public.project_phases (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  start_month integer not null,
  end_month integer not null,
  order_index integer not null,
  created_at timestamptz not null default now()
);

-- 6. Milestones
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.project_phases(id) on delete cascade,
  title text not null,
  description text not null default '',
  start_day_offset integer not null default 1,
  end_day_offset integer not null default 30,
  due_date date,
  team_id uuid references public.teams(id) on delete set null,
  ethics_required boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  deliverable text not null default '',
  definition_of_done text[] not null default '{}',
  team_id uuid not null references public.teams(id) on delete restrict,
  priority text not null check (priority in ('Low', 'Medium', 'High', 'Urgent')) default 'Medium',
  status text not null check (
    status in (
      'Not Started',
      'In Progress',
      'Submitted for Review',
      'Revision Required',
      'Approved',
      'Blocked'
    )
  ) default 'Not Started',
  start_day_offset integer not null default 1,
  due_day_offset integer not null default 7,
  start_date date,
  due_date date,
  milestone_id uuid references public.milestones(id) on delete set null,
  reviewer_id uuid references public.profiles(id) on delete set null,
  reference_links text not null default '',
  reopen_reason text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Task Assignees (supports single or multiple assignees)
create table if not exists public.task_assignees (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unique (task_id, user_id)
);

-- 9. Task Dependencies
create table if not exists public.task_dependencies (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  depends_on_task_id uuid not null references public.tasks(id) on delete cascade,
  check (task_id <> depends_on_task_id),
  unique (task_id, depends_on_task_id)
);

-- 10. Task Comments
create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  comment text not null,
  created_at timestamptz not null default now()
);

-- 11. Task Submissions (preserves revision history)
create table if not exists public.task_submissions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  submission_text text not null,
  attachment_url text not null default '',
  submitted_at timestamptz not null default now(),
  revision_number integer not null default 1
);

-- 12. Daily Updates
create table if not exists public.daily_updates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  update_date date not null default current_date,
  completed_today text not null,
  next_steps text not null,
  is_blocked boolean not null default false,
  blocker_description text not null default '',
  needs_leadership_help boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, update_date)
);

-- 13. Blockers
create table if not exists public.blockers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  reported_by uuid not null references public.profiles(id) on delete cascade,
  related_task_id uuid references public.tasks(id) on delete set null,
  severity text not null check (severity in ('Low', 'Medium', 'High', 'Critical')) default 'Medium',
  date_reported date not null default current_date,
  assigned_resolver uuid references public.profiles(id) on delete set null,
  resolution_status text not null check (resolution_status in ('Open', 'In Progress', 'Resolved')) default 'Open',
  resolution_notes text not null default '',
  created_at timestamptz not null default now()
);

-- 14. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  link_path text not null default '/my-tasks',
  related_task_id uuid references public.tasks(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 15. Document Records (Dataset Management + Safety Validation Tracking)
create table if not exists public.document_records (
  id uuid primary key default gen_random_uuid(),
  doc_code text not null unique, -- e.g. CSB-2025-001
  title text not null,
  source_org text not null,
  source_url text not null default '',
  publication_date date,
  document_type text not null default 'Safety Report',
  extracted_section text not null default '',
  word_count integer not null default 0 check (word_count >= 0),
  is_synthetic boolean not null default false,
  reuse_permission_note text not null default '',
  collected_by uuid references public.profiles(id) on delete set null,
  checked_by uuid references public.profiles(id) on delete set null,
  status text not null check (
    status in (
      'Collected',
      'Extracted',
      'Ready for Cleaning',
      'Cleaned',
      'De-identified',
      'Annotated',
      'Approved'
    )
  ) default 'Collected',
  folder text not null check (folder in ('raw', 'text', 'clean', 'annotated', 'logs')) default 'raw',
  safety_check_status text not null check (safety_check_status in ('Pending', 'Verified', 'Critical Error')) default 'Pending',
  safety_notes text not null default '',
  created_at timestamptz not null default now()
);

-- 16. Review History
create table if not exists public.review_history (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  decision text not null check (decision in ('Approved', 'Revision Required', 'Rejected', 'Recommended', 'Reopened')),
  comments text not null,
  created_at timestamptz not null default now()
);

-- 17. Activity Logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);

-- Indexes for common queries
create index if not exists idx_tasks_team_status on public.tasks(team_id, status);
create index if not exists idx_task_assignees_user on public.task_assignees(user_id);
create index if not exists idx_daily_updates_user_date on public.daily_updates(user_id, update_date desc);
create index if not exists idx_notifications_user_read on public.notifications(user_id, is_read);
create index if not exists idx_document_records_status on public.document_records(status);

-- Trigger for tasks.updated_at
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();
