-- Guided lessons a learner finished, so they follow the account to a new phone.
create table if not exists public.lesson_completions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id text not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

alter table public.lesson_completions enable row level security;

drop policy if exists lesson_completions_select_own on public.lesson_completions;
create policy lesson_completions_select_own on public.lesson_completions
  for select using (auth.uid() = user_id);

drop policy if exists lesson_completions_insert_own on public.lesson_completions;
create policy lesson_completions_insert_own on public.lesson_completions
  for insert with check (auth.uid() = user_id);

revoke all on table public.lesson_completions from anon;
grant select, insert on table public.lesson_completions to authenticated;
grant select, insert, update, delete on table public.lesson_completions to service_role;
