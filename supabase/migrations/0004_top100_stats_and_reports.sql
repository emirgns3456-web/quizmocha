-- QuizMocha — Top 100 richer stats + recorded support reports.
--
-- Run after 0003_top100.sql. Idempotent: safe to run more than once.
-- Backward compatible: every new column on game_results is nullable and the
-- original top_scores columns keep their names, order and types. Legacy rows
-- simply report null/zero derived stats until new games are played.

-- ---------------------------------------------------------------------------
-- 1. Extra per-game summary columns (server-computed stats sent on
--    game_finished). Written by the browser alongside the existing row; when
--    this migration has not been applied yet the browser falls back to writing
--    the original columns only.
-- ---------------------------------------------------------------------------
alter table public.game_results
  add column if not exists correct integer,
  add column if not exists wrong integer,
  add column if not exists unanswered integer,
  add column if not exists best_streak integer,
  add column if not exists avg_ms integer,
  add column if not exists players integer,
  add column if not exists rank integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'game_results_summary_check'
  ) then
    alter table public.game_results
      add constraint game_results_summary_check check (
        (correct is null or correct between 0 and 100)
        and (wrong is null or wrong between 0 and 100)
        and (unanswered is null or unanswered between 0 and 100)
        and (best_streak is null or best_streak between 0 and 100)
        and (avg_ms is null or avg_ms between 0 and 600000)
        and (players is null or players between 1 and 100)
        and (rank is null or rank between 1 and 100)
      );
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 2. Leaderboard view.
--    Ranking stays "best single game score" (existing behaviour). New trailing
--    columns add real aggregates from saved results:
--      games_played  total finished games saved by the player
--      wins          saved games where the player finished rank 1
--      win_rate      wins / games with a recorded rank (null until at least
--                    one game has a recorded rank)
--      total_points  sum of scores across saved games
--    The view no longer hard-limits to 100 rows so the UI can compute a
--    signed-in player's own rank even when it is below the top 100; the
--    client still requests at most 100 rows for the visible board.
--    Wins only count rows recorded after migration 0004 (legacy rows have no
--    rank column), so no win is ever invented.
--    NOTE: replace requires appending columns only; existing 6 columns keep
--    their original order and types.
-- ---------------------------------------------------------------------------
create or replace view public.top_scores
with (security_invoker = false, security_barrier = true) as
with best_per_player as (
  select distinct on (g.user_id)
    g.user_id,
    g.score,
    g.questions,
    g.played_at
  from public.game_results g
  order by g.user_id, g.score desc, g.played_at asc
),
aggregates as (
  select
    g.user_id,
    count(*)::int as games_played,
    (count(*) filter (where g.rank is not null))::int as ranked_games,
    (count(*) filter (where g.rank = 1))::int as wins,
    coalesce(sum(g.score), 0)::bigint as total_points
  from public.game_results g
  group by g.user_id
)
select
  row_number() over (
    order by b.score desc, b.played_at asc, p.username asc
  )::int as rank,
  p.username,
  p.avatar,
  b.score,
  b.questions,
  b.played_at,
  a.games_played,
  a.wins,
  case
    when a.ranked_games > 0
      then round(a.wins::numeric / a.ranked_games, 4)
    else null
  end as win_rate,
  a.total_points
from best_per_player b
join public.profiles p on p.id = b.user_id
join aggregates a on a.user_id = b.user_id
order by b.score desc, b.played_at asc, p.username asc;

revoke all on public.top_scores from anon, authenticated;
grant select on public.top_scores to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Support reports.
--    INSERT-only for the public API: anyone may submit a report, nobody can
--    read the table with the anon/authenticated key. The support team reads
--    rows through the Supabase dashboard / service role. No update/delete.
--    Basic spam protection: DB length/format checks + client honeypot,
--    minimum fill time and a short per-browser cooldown.
-- ---------------------------------------------------------------------------
create table if not exists public.support_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  topic text not null check (topic in ('bug', 'question', 'account', 'other')),
  room_code text check (room_code is null or room_code ~ '^[A-Z0-9]{4,8}$'),
  message text not null check (char_length(btrim(message)) between 10 and 2000),
  contact text check (contact is null or char_length(contact) <= 200),
  status text not null default 'open' check (status in ('open', 'triaged', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists support_reports_created_idx
  on public.support_reports (created_at desc);

alter table public.support_reports enable row level security;

drop policy if exists "anyone can submit a support report" on public.support_reports;
create policy "anyone can submit a support report"
  on public.support_reports for insert
  to anon, authenticated
  with check (
    topic in ('bug', 'question', 'account', 'other')
    and char_length(btrim(message)) between 10 and 2000
    and (room_code is null or room_code ~ '^[A-Z0-9]{4,8}$')
    and (contact is null or char_length(contact) <= 200)
    and (user_id is null or (auth.uid() is not null and auth.uid() = user_id))
  );

revoke all on public.support_reports from anon, authenticated;
grant insert on public.support_reports to anon, authenticated;

notify pgrst, 'reload schema';
