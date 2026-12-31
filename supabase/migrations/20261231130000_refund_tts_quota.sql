-- Gives back one voice play that was reserved with consume_tts_quota when the voice provider then
-- failed, so nobody pays for audio they never heard. The function works without this migration:
-- until it is applied, a failed play still counts, as it does today.
create or replace function public.refund_tts_quota(
  p_user_id uuid,
  p_usage_date date,
  p_chars integer
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  update public.tts_usage
  set request_count = greatest(request_count - 1, 0),
      char_count = greatest(char_count - greatest(coalesce(p_chars, 0), 0), 0)
  where user_id = p_user_id
    and usage_date = p_usage_date;
end;
$$;

revoke all on function public.refund_tts_quota(uuid, date, integer) from public;
revoke all on function public.refund_tts_quota(uuid, date, integer) from anon, authenticated;
grant execute on function public.refund_tts_quota(uuid, date, integer) to service_role;
