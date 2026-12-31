-- Daily AI coach message quota per authenticated user (enforced in ai-chat-coach Edge Function).

create table public.ai_coach_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  usage_date date not null default (timezone('utc', now()))::date,
  message_count integer not null default 0 check (message_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);

create index ai_coach_usage_user_date_idx on public.ai_coach_usage (user_id, usage_date desc);

create trigger ai_coach_usage_set_updated_at
  before update on public.ai_coach_usage
  for each row execute procedure public.set_updated_at();

alter table public.ai_coach_usage enable row level security;

create policy ai_coach_usage_select_own on public.ai_coach_usage
  for select using (auth.uid() = user_id);

revoke all on table public.ai_coach_usage from anon;

grant select on table public.ai_coach_usage to authenticated;

-- Writes only via service role in Edge Function.
