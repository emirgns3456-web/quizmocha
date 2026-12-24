-- QuizMocha - public quiz library, cloud-saved Studio quizzes, moderation,
-- likes and solo game results.
--
-- Run after 0005_top100_total_points_ranking.sql. Idempotent: safe to run
-- more than once. No existing table or row is removed or rewritten.

-- ---------------------------------------------------------------------------
-- 1. Cloud quizzes.
--    Owners can create private drafts, submit them for moderation and manage
--    their own rows. Only moderator/service-role writes (auth.uid() is null)
--    may set status to 'approved' or 'rejected'; the trigger below blocks an
--    owner from approving their own quiz through the public API.
--    Public/unlisted quizzes are readable only after approval. Editing an
--    approved quiz's content sends it back to 'pending'.
-- ---------------------------------------------------------------------------
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 60),
  description text not null default '' check (char_length(description) <= 160),
  category text not null default 'general'
    check (category ~ '^[a-z0-9-]{2,32}$'),
  difficulty text not null default 'medium'
    check (difficulty in ('easy', 'medium', 'hard')),
  tags text[] not null default '{}'
    check (array_length(tags, 1) is null or array_length(tags, 1) <= 5),
  questions jsonb not null
    check (jsonb_typeof(questions) = 'array'
      and jsonb_array_length(questions) between 1 and 30),
  visibility text not null default 'private'
    check (visibility in ('private', 'unlisted', 'public')),
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'approved', 'rejected')),
  moderation_note text
    check (moderation_note is null or char_length(moderation_note) <= 500),
  play_count integer not null default 0 check (play_count >= 0),
  like_count integer not null default 0 check (like_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists quizzes_public_idx
  on public.quizzes (status, visibility, published_at desc)
  where status = 'approved' and visibility = 'public';

create index if not exists quizzes_owner_idx
  on public.quizzes (owner_id, updated_at desc);

create index if not exists quizzes_category_idx
  on public.quizzes (category)
  where status = 'approved' and visibility = 'public';

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists quizzes_touch_updated_at on public.quizzes;
create trigger quizzes_touch_updated_at
  before update on public.quizzes
  for each row execute function public.touch_updated_at();

create or replace function public.guard_quiz_moderation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  signed_in uuid := auth.uid();
  content_changed boolean := false;
begin
  if signed_in is not null and (tg_op = 'INSERT' or new.owner_id = signed_in) then
    -- Owners cannot approve or reject their own submissions.
    if new.status in ('approved', 'rejected')
       and (tg_op = 'INSERT' or old.status is distinct from new.status) then
      raise exception 'only moderators can approve or reject quizzes'
        using errcode = '42501';
    end if;
    if tg_op = 'INSERT' then
      new.owner_id := signed_in;
    end if;
    -- Only the owner's own row can be edited; RLS enforces this too, this
    -- trigger catches any policy mistake.
    if tg_op = 'UPDATE' and old.owner_id <> signed_in then
      raise exception 'not quiz owner' using errcode = '42501';
    end if;
    -- Editing approved content requires a fresh moderation pass.
    if tg_op = 'UPDATE' and old.status = 'approved' then
      content_changed :=
        old.title is distinct from new.title
        or old.description is distinct from new.description
        or old.category is distinct from new.category
        or old.difficulty is distinct from new.difficulty
        or old.tags is distinct from new.tags
        or old.questions is distinct from new.questions;
      if content_changed then
        new.status := 'pending';
        new.published_at := null;
      end if;
    end if;
  elsif signed_in is null then
    -- Service-role / dashboard moderation path.
    if new.status = 'approved' and old.status is distinct from 'approved' then
      new.published_at := now();
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists quizzes_guard_moderation on public.quizzes;
create trigger quizzes_guard_moderation
  before insert or update on public.quizzes
  for each row execute function public.guard_quiz_moderation();

alter table public.quizzes enable row level security;

drop policy if exists "approved quizzes are publicly readable" on public.quizzes;
create policy "approved quizzes are publicly readable"
  on public.quizzes for select
  to anon, authenticated
  using (status = 'approved' and visibility in ('public', 'unlisted'));

drop policy if exists "owners read their own quizzes" on public.quizzes;
create policy "owners read their own quizzes"
  on public.quizzes for select
  to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "owners create their own quizzes" on public.quizzes;
create policy "owners create their own quizzes"
  on public.quizzes for insert
  to authenticated
  with check (auth.uid() = owner_id and status in ('draft', 'pending'));

drop policy if exists "owners update their own quizzes" on public.quizzes;
create policy "owners update their own quizzes"
  on public.quizzes for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id and status in ('draft', 'pending'));

drop policy if exists "owners delete their own quizzes" on public.quizzes;
create policy "owners delete their own quizzes"
  on public.quizzes for delete
  to authenticated
  using (auth.uid() = owner_id);

revoke all on public.quizzes from anon, authenticated;
grant select on public.quizzes to anon;
grant select, insert, update, delete on public.quizzes to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Likes and real play counts.
-- ---------------------------------------------------------------------------
create table if not exists public.quiz_likes (
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (quiz_id, user_id)
);

alter table public.quiz_likes enable row level security;

drop policy if exists "like counts are public" on public.quiz_likes;
create policy "like counts are public"
  on public.quiz_likes for select
  to anon, authenticated
  using (true);

drop policy if exists "users like as themselves" on public.quiz_likes;
create policy "users like as themselves"
  on public.quiz_likes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "users remove their own like" on public.quiz_likes;
create policy "users remove their own like"
  on public.quiz_likes for delete
  to authenticated
  using (auth.uid() = user_id);

revoke all on public.quiz_likes from anon, authenticated;
grant select on public.quiz_likes to anon, authenticated;
grant insert, delete on public.quiz_likes to authenticated;

create or replace function public.sync_quiz_like_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.quizzes
      set like_count = like_count + 1
      where id = new.quiz_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.quizzes
      set like_count = greatest(like_count - 1, 0)
      where id = old.quiz_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists quiz_likes_count on public.quiz_likes;
create trigger quiz_likes_count
  after insert or delete on public.quiz_likes
  for each row execute function public.sync_quiz_like_count();

create or replace function public.increment_quiz_play(p_quiz_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.quizzes
    set play_count = play_count + 1
    where id = p_quiz_id
      and status = 'approved'
      and visibility = 'public';
end;
$$;

revoke all on function public.increment_quiz_play(uuid) from public;
grant execute on function public.increment_quiz_play(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Solo results: XP, finished solo rounds and daily challenge streak.
--    Write-once rows owned by the signed-in player. Guests keep their solo
--    history locally and never need an account.
-- ---------------------------------------------------------------------------
create table if not exists public.solo_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null check (mode in ('standard', 'daily', 'speed', 'survival')),
  quiz_slug text not null default 'mixed'
    check (quiz_slug ~ '^[a-z0-9-]{2,32}$'),
  score integer not null check (score >= 0 and score <= 100000),
  correct integer not null check (correct between 0 and 500),
  wrong integer not null check (wrong between 0 and 500),
  total integer not null check (total between 1 and 500),
  best_streak integer not null default 0 check (best_streak between 0 and 500),
  xp integer not null default 0 check (xp between 0 and 10000),
  daily_date date,
  played_at timestamptz not null default now()
);

create index if not exists solo_results_user_played_idx
  on public.solo_results (user_id, played_at desc);

create unique index if not exists solo_results_daily_once_idx
  on public.solo_results (user_id, daily_date)
  where mode = 'daily' and daily_date is not null;

alter table public.solo_results enable row level security;

drop policy if exists "players read their own solo results" on public.solo_results;
create policy "players read their own solo results"
  on public.solo_results for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "players record their own solo results" on public.solo_results;
create policy "players record their own solo results"
  on public.solo_results for insert
  to authenticated
  with check (auth.uid() = user_id);

revoke all on public.solo_results from anon, authenticated;
grant select, insert on public.solo_results to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Weekly and monthly multiplayer leaderboards (real recorded games only).
--    Same aggregation as top_scores, restricted to the trailing 7 / 30 days.
-- ---------------------------------------------------------------------------
create or replace view public.weekly_top_scores
with (security_invoker = false, security_barrier = true) as
with recent as (
  select g.*
  from public.game_results g
  where g.played_at >= now() - interval '7 days'
),
per_player as (
  select
    r.user_id,
    coalesce(sum(r.score), 0)::bigint as total_points,
    count(*)::int as games_played,
    (count(*) filter (where r.rank = 1))::int as wins,
    max(r.score)::int as best_score
  from recent r
  group by r.user_id
)
select
  row_number() over (
    order by p.total_points desc, p.games_played desc, pr.username asc
  )::int as rank,
  pr.username,
  pr.avatar,
  p.total_points,
  p.games_played,
  p.wins,
  p.best_score
from per_player p
join public.profiles pr on pr.id = p.user_id
order by p.total_points desc, p.games_played desc, pr.username asc;

create or replace view public.monthly_top_scores
with (security_invoker = false, security_barrier = true) as
with recent as (
  select g.*
  from public.game_results g
  where g.played_at >= now() - interval '30 days'
),
per_player as (
  select
    r.user_id,
    coalesce(sum(r.score), 0)::bigint as total_points,
    count(*)::int as games_played,
    (count(*) filter (where r.rank = 1))::int as wins,
    max(r.score)::int as best_score
  from recent r
  group by r.user_id
)
select
  row_number() over (
    order by p.total_points desc, p.games_played desc, pr.username asc
  )::int as rank,
  pr.username,
  pr.avatar,
  p.total_points,
  p.games_played,
  p.wins,
  p.best_score
from per_player p
join public.profiles pr on pr.id = p.user_id
order by p.total_points desc, p.games_played desc, pr.username asc;

revoke all on public.weekly_top_scores from anon, authenticated;
grant select on public.weekly_top_scores to anon, authenticated;
revoke all on public.monthly_top_scores from anon, authenticated;
grant select on public.monthly_top_scores to anon, authenticated;
