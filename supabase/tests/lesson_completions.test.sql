-- Learners can save and read only their own finished lessons, and deletion cascades.
insert into auth.users (id) values
  ('00000000-0000-0000-0000-0000000000c1'), ('00000000-0000-0000-0000-0000000000c2');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
insert into public.lesson_completions (user_id, lesson_id)
values ('00000000-0000-0000-0000-0000000000c1', 'lesson-1') on conflict do nothing;
insert into public.lesson_completions (user_id, lesson_id)
values ('00000000-0000-0000-0000-0000000000c1', 'lesson-1') on conflict do nothing;
do $$ begin
  insert into public.lesson_completions (user_id, lesson_id)
  values ('00000000-0000-0000-0000-0000000000c2', 'lesson-1');
  raise exception 'saved a lesson for someone else';
exception when insufficient_privilege then null;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', false);
do $$ begin
  assert (select count(*) from public.lesson_completions) = 0, 'can read another learner''s lessons';
end $$;
reset role;

do $$ begin
  assert (select count(*) from public.lesson_completions) = 1, 'the lesson was not saved once';
end $$;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';
do $$ begin
  assert (select count(*) from public.lesson_completions) = 0, 'lesson_completions not cascaded';
end $$;
\echo 'lesson_completions.test.sql: all checks passed'
