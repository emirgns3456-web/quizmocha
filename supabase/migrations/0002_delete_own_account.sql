-- QuizMocha — let a signed-in player delete their own account.
--
-- Run this after 0001_profiles_and_results.sql (SQL Editor -> New query ->
-- paste -> Run, or `supabase db push`). Idempotent: re-running replaces the
-- function safely.
--
-- Deleting the auth.users row cascades to public.profiles and
-- public.game_results (both reference auth.users(id) on delete cascade), so
-- the player's profile and game history are removed as well.

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  delete from auth.users where id = uid;
end;
$$;

-- Only signed-in users may call the function; anonymous visitors may not.
revoke all on function public.delete_own_account() from public;
revoke all on function public.delete_own_account() from anon;
grant execute on function public.delete_own_account() to authenticated;
