-- 오늘의 영어: 계정별 진도 저장용 테이블
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여 넣고 Run 을 누른다. 여러 번 실행해도 안전하다.

-- 카드별 복습 상태 (SM-2)
create table if not exists public.card_progress (
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  card_id       text        not null check (char_length(card_id) between 1 and 40),
  repetitions   integer     not null check (repetitions >= 0),
  interval_days integer     not null check (interval_days >= 0),
  ease_factor   real        not null check (ease_factor between 1 and 5),
  due_date      date        not null,
  last_reviewed date        not null,
  updated_at    timestamptz not null default now(),
  primary key (user_id, card_id)
);

-- 익힌 카드 표시 ('알아요'로 답한 카드). 테이블을 먼저 만든 프로젝트에도 칸을 추가한다.
alter table public.card_progress
  add column if not exists mastered boolean not null default false;

-- 날짜별 학습량 (연속 학습·달력용)
create table if not exists public.daily_record (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  study_date date        not null,
  count      integer     not null check (count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, study_date)
);

-- 계정별 상태 (승급 시험으로 열어 둔 가장 높은 레벨)
create table if not exists public.user_state (
  user_id      uuid        primary key default auth.uid() references auth.users (id) on delete cascade,
  opened_level integer     not null default 1 check (opened_level between 1 and 100),
  updated_at   timestamptz not null default now()
);

-- 행 단위 보안: 로그인한 본인의 행만 읽고 쓸 수 있다
alter table public.card_progress enable row level security;
alter table public.daily_record  enable row level security;
alter table public.user_state    enable row level security;

drop policy if exists "own card_progress" on public.card_progress;
create policy "own card_progress" on public.card_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own daily_record" on public.daily_record;
create policy "own daily_record" on public.daily_record
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own user_state" on public.user_state;
create policy "own user_state" on public.user_state
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 로그인하지 않은 접근은 모두 막는다
revoke all on public.card_progress from anon;
revoke all on public.daily_record  from anon;
revoke all on public.user_state    from anon;
