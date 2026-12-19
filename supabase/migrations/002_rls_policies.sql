-- TeamFlow Row Level Security (RLS) Policies

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.profiles where auth_user_id = auth.uid() limit 1;
$$;

create or replace function public.is_project_lead()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where auth_user_id = auth.uid()
      and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.project_settings enable row level security;
alter table public.project_phases enable row level security;
alter table public.milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.task_assignees enable row level security;
alter table public.task_dependencies enable row level security;
alter table public.task_comments enable row level security;
alter table public.task_submissions enable row level security;
alter table public.daily_updates enable row level security;
alter table public.blockers enable row level security;
alter table public.notifications enable row level security;
alter table public.document_records enable row level security;
alter table public.review_history enable row level security;
alter table public.activity_logs enable row level security;

-- Profiles: all authenticated users can read basic directory; users can update own profile; leads can manage all
create policy "Authenticated read profiles" on public.profiles for select to authenticated using (true);
create policy "Users update own profile" on public.profiles for update to authenticated
  using (auth_user_id = auth.uid())
  with check (auth_user_id = auth.uid());
create policy "Leads manage profiles" on public.profiles for all to authenticated
  using (public.is_project_lead())
  with check (public.is_project_lead());

-- Teams & Memberships
create policy "Authenticated read teams" on public.teams for select to authenticated using (true);
create policy "Leads manage teams" on public.teams for all to authenticated using (public.is_project_lead()) with check (public.is_project_lead());
create policy "Authenticated read team_members" on public.team_members for select to authenticated using (true);
create policy "Leads manage team_members" on public.team_members for all to authenticated using (public.is_project_lead()) with check (public.is_project_lead());

-- Project Settings, Phases, Milestones
create policy "Authenticated read settings" on public.project_settings for select to authenticated using (true);
create policy "Leads manage settings" on public.project_settings for all to authenticated using (public.is_project_lead()) with check (public.is_project_lead());
create policy "Authenticated read phases" on public.project_phases for select to authenticated using (true);
create policy "Leads manage phases" on public.project_phases for all to authenticated using (public.is_project_lead()) with check (public.is_project_lead());
create policy "Authenticated read milestones" on public.milestones for select to authenticated using (true);
create policy "Leads manage milestones" on public.milestones for all to authenticated using (public.is_project_lead()) with check (public.is_project_lead());

-- Tasks: leads full access; assigned members can update status without self-approving
create policy "Authenticated read tasks" on public.tasks for select to authenticated using (true);
create policy "Leads insert tasks" on public.tasks for insert to authenticated with check (public.is_project_lead());
create policy "Leads delete tasks" on public.tasks for delete to authenticated using (public.is_project_lead());
create policy "Leads update tasks" on public.tasks for update to authenticated using (public.is_project_lead()) with check (public.is_project_lead());
create policy "Assigned members update own task status" on public.tasks for update to authenticated
  using (
    exists (
      select 1 from public.task_assignees ta
      where ta.task_id = id and ta.user_id = public.current_profile_id()
    )
  )
  with check (
    status in ('Not Started', 'In Progress', 'Submitted for Review', 'Blocked')
  );

-- Assignees & Dependencies
create policy "Authenticated read assignees" on public.task_assignees for select to authenticated using (true);
create policy "Leads manage assignees" on public.task_assignees for all to authenticated using (public.is_project_lead()) with check (public.is_project_lead());
create policy "Authenticated read dependencies" on public.task_dependencies for select to authenticated using (true);
create policy "Leads manage dependencies" on public.task_dependencies for all to authenticated using (public.is_project_lead()) with check (public.is_project_lead());

-- Comments & Submissions
create policy "Authenticated read comments" on public.task_comments for select to authenticated using (true);
create policy "Authenticated insert own comments" on public.task_comments for insert to authenticated
  with check (author_id = public.current_profile_id());
create policy "Authenticated read submissions" on public.task_submissions for select to authenticated using (true);
create policy "Assigned members insert submissions" on public.task_submissions for insert to authenticated
  with check (
    submitted_by = public.current_profile_id()
    and (
      public.is_project_lead()
      or exists (
        select 1 from public.task_assignees ta
        where ta.task_id = task_id and ta.user_id = public.current_profile_id()
      )
    )
  );

-- Daily Updates
create policy "Authenticated read daily updates" on public.daily_updates for select to authenticated using (true);
create policy "Users upsert own daily updates" on public.daily_updates for insert to authenticated
  with check (user_id = public.current_profile_id() or public.is_project_lead());
create policy "Users update own daily updates" on public.daily_updates for update to authenticated
  using (user_id = public.current_profile_id() or public.is_project_lead())
  with check (user_id = public.current_profile_id() or public.is_project_lead());

-- Blockers
create policy "Authenticated read blockers" on public.blockers for select to authenticated using (true);
create policy "Authenticated insert blockers" on public.blockers for insert to authenticated
  with check (reported_by = public.current_profile_id() or public.is_project_lead());
create policy "Leads or resolvers update blockers" on public.blockers for update to authenticated
  using (public.is_project_lead() or assigned_resolver = public.current_profile_id());

-- Notifications
create policy "Users read own notifications" on public.notifications for select to authenticated
  using (user_id = public.current_profile_id());
create policy "Users update own notifications" on public.notifications for update to authenticated
  using (user_id = public.current_profile_id());
create policy "Authenticated insert notifications" on public.notifications for insert to authenticated
  with check (true);

-- Document Records
create policy "Authenticated read documents" on public.document_records for select to authenticated using (true);
create policy "Authenticated insert documents" on public.document_records for insert to authenticated with check (true);
create policy "Authenticated update documents" on public.document_records for update to authenticated using (true);

-- Review History & Activity Logs
create policy "Authenticated read review history" on public.review_history for select to authenticated using (true);
create policy "Leads or designated reviewer insert review" on public.review_history for insert to authenticated
  with check (
    public.is_project_lead()
    or (
      reviewer_id = public.current_profile_id()
      and decision in ('Revision Required', 'Recommended')
    )
  );
create policy "Authenticated read activity logs" on public.activity_logs for select to authenticated using (true);
create policy "Authenticated insert activity logs" on public.activity_logs for insert to authenticated with check (true);
