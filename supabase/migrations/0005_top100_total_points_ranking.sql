-- QuizMocha — Top 100: rank players by total points.
--
-- Run after 0004_top100_stats_and_reports.sql. Idempotent: safe to run more
-- than once. Keeps every existing top_scores column in the same order and
-- type and appends one trailing marker column, `ranking_basis`, so the web
-- client can tell this view apart from the older best-single-game view and
-- fall back gracefully until this migration is applied.
--
-- Ranking metric:
--   total_points  sum of all saved game scores for the player (primary)
--   score         player's best single game score (tie-breaker)
--   played_at     date of that best game, then username (stable ties)
--
-- `score`, `questions` and `played_at` still describe the player's best
-- single game for display/backward compatibility; `rank` is now computed
-- from total points. The view intentionally has no LIMIT so the UI can look
-- up a signed-in player's rank even when it is below the visible top 100;
-- the client requests at most 100 rows for the board.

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
    order by a.total_points desc, b.score desc, b.played_at asc, p.username asc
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
  a.total_points,
  'total_points'::text as ranking_basis
from best_per_player b
join public.profiles p on p.id = b.user_id
join aggregates a on a.user_id = b.user_id
order by a.total_points desc, b.score desc, b.played_at asc, p.username asc;

revoke all on public.top_scores from anon, authenticated;
grant select on public.top_scores to anon, authenticated;

notify pgrst, 'reload schema';
