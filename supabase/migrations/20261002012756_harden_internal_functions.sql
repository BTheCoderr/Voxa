alter function public.set_updated_at() set search_path = pg_catalog, public;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- Trigger functions are invoked by their triggers and do not need Data API callers.
revoke execute on function public.set_updated_at() from public, anon, authenticated;
