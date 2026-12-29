-- Minimal stand-in for the Supabase platform objects the migrations depend on,
-- so migrations can be applied to a vanilla Postgres in CI. NOT a migration.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text);

create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

grant usage on schema public, auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

-- Production has this helper from the Supabase platform, not from a migration;
-- 20261002012756 revokes access to it.
create or replace function public.rls_auto_enable() returns void
language sql as $$ select $$;
