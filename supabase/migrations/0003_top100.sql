-- QuizMocha - public Top 100 leaderboard.
--
-- Run this once in the Supabase dashboard (SQL Editor -> New query -> paste ->
-- Run), after 0001_profiles_and_results.sql and 0002_delete_own_account.sql.
-- It is written to be idempotent, so re-running it is safe.

-- Public, read-only view of the top 100 players by their best single game.
--
-- game_results is protected by RLS (players can only read their own rows), so
-- the view intentionally runs with its owner's rights (security_invoker =
-- false) to compute the leaderboard. It only exposes data that is already
-- public or harmless: username, avatar, score, question count and game date -
-- never user ids or emails. The site queries it with the anon key via
-- GET /rest/v1/top_scores?select=...&order=rank.asc&limit=100.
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
)
select
  row_number() over (
    order by b.score desc, b.played_at asc, p.username asc
  )::int as rank,
  p.username,
  p.avatar,
  b.score,
  b.questions,
  b.played_at
from best_per_player b
join public.profiles p on p.id = b.user_id
order by b.score desc, b.played_at asc, p.username asc
limit 100;

-- Anyone (including signed-out visitors) may read the leaderboard; nobody
-- gets write access through the view.
revoke all on public.top_scores from anon, authenticated;
grant select on public.top_scores to anon, authenticated;

-- Ask PostgREST (Supabase's API layer) to pick up the new view immediately.
notify pgrst, 'reload schema';
