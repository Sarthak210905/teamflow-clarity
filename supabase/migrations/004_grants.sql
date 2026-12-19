-- 004_grants.sql
-- Ensures the authenticated role has table-level SQL privileges (RLS policies in 002_rls_policies.sql
-- still enforce row-level security on every query).

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
