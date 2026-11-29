-- 운동 기록 저장 테이블: 한 사람당 한 줄(JSON)
create table if not exists public.workout_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.workout_state enable row level security;
-- 본인 기록만 읽고 쓰기
create policy "own row select" on public.workout_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "own row insert" on public.workout_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own row update" on public.workout_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own row delete" on public.workout_state for delete to authenticated using ((select auth.uid()) = user_id);
