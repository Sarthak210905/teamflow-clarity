-- 003_auto_claim_profile.sql
-- Eliminates manual User UID copying: lets unclaimed members (like Pranjal & the 12 members)
-- link their own Supabase Auth account to their preconfigured TeamFlow profile on signup/login.

-- 1. Allow unauthenticated (anon) users on the Login/Register screen to see ONLY
--    unclaimed profile names (id, full_name, specialization, role) — never exposing emails.
create or replace function public.list_unclaimed_profiles()
returns table (
  id uuid,
  full_name text,
  specialization text,
  role text
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.full_name, p.specialization, p.role
  from public.profiles p
  where p.auth_user_id is null
  order by p.role asc, p.full_name asc;
$$;

grant execute on function public.list_unclaimed_profiles() to anon, authenticated;

-- 2. Allow a newly signed-up or logged-in user to claim an unclaimed profile once.
--    Cannot overwrite an already-claimed profile!
create or replace function public.claim_profile(p_profile_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  -- If this auth user already owns a profile, nothing to do
  if exists (select 1 from public.profiles where auth_user_id = v_uid) then
    return true;
  end if;

  select email into v_email from auth.users where id = v_uid;

  update public.profiles
  set auth_user_id = v_uid,
      email = coalesce(email, v_email)
  where id = p_profile_id
    and auth_user_id is null;

  return found;
end;
$$;

grant execute on function public.claim_profile(uuid) to authenticated;

-- 3. Auto-link on login if an email already matches a profile row
create or replace function public.auto_link_profile_by_email()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    return false;
  end if;

  if exists (select 1 from public.profiles where auth_user_id = v_uid) then
    return true;
  end if;

  select email into v_email from auth.users where id = v_uid;

  update public.profiles
  set auth_user_id = v_uid
  where lower(email) = lower(v_email)
    and auth_user_id is null;

  return found;
end;
$$;

grant execute on function public.auto_link_profile_by_email() to authenticated;
