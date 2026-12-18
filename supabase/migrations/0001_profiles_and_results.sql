-- QuizMocha — accounts, profiles and game history.
--
-- Run this once in the Supabase dashboard (SQL Editor -> New query -> paste ->
-- Run), or with `supabase db push` if you use the Supabase CLI.
-- It is written to be idempotent, so re-running it is safe.

-- ---------------------------------------------------------------------------
-- 1. Profiles: one public row per auth user (username + avatar).
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (char_length(username) between 3 and 20),
  avatar text not null default '🙂|#E9B44C' check (char_length(avatar) between 1 and 64),
  created_at timestamptz not null default now()
);

-- Usernames are unique regardless of upper/lower case.
create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));

alter table public.profiles enable row level security;

drop policy if exists "profiles are publicly readable" on public.profiles;
create policy "profiles are publicly readable"
  on public.profiles for select
  using (true);

drop policy if exists "users insert their own profile" on public.profiles;
create policy "users insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "users update their own profile" on public.profiles;
create policy "users update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Table-level privileges: anyone may read profiles, only signed-in users may
-- write (RLS then limits writes to their own row). No client deletes; deleting
-- the auth user cascades to the profile.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Auto-create a profile when a user signs up.
--    Reads the username + avatar passed in signUp({ options: { data } }),
--    sanitises them, and appends a suffix if the name is already taken.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  candidate text;
  n int := 0;
begin
  base := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    split_part(coalesce(new.email, 'player'), '@', 1),
    'player'
  );
  base := regexp_replace(base, '[^A-Za-z0-9_]+', '_', 'g');
  base := trim(both '_' from base);
  if char_length(base) < 3 then
    base := 'player_' || substr(md5(new.id::text), 1, 6);
  end if;
  base := left(base, 20);

  candidate := base;
  while exists (
    select 1 from public.profiles p where lower(p.username) = lower(candidate)
  ) loop
    n := n + 1;
    candidate := left(base, 20 - char_length(n::text) - 1) || '_' || n;
  end loop;

  insert into public.profiles (id, username, avatar)
  values (
    new.id,
    candidate,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'avatar', ''), '🙂|#E9B44C'), 64)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 3. Game history: a row per finished game for a signed-in player.
--    The browser inserts its own score when a game finishes; there is no
--    update/delete policy, so rows are write-once. RLS makes sure a player can
--    only read and write rows tied to their own user id.
-- ---------------------------------------------------------------------------
create table if not exists public.game_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  room_code text not null check (room_code ~ '^[A-Z0-9]{4,8}$'),
  score integer not null check (score >= 0 and score <= 1000000),
  questions integer not null check (questions >= 0 and questions <= 100),
  played_at timestamptz not null default now()
);

create index if not exists game_results_user_played_idx
  on public.game_results (user_id, played_at desc);

alter table public.game_results enable row level security;

drop policy if exists "players read their own results" on public.game_results;
create policy "players read their own results"
  on public.game_results for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "players record their own results" on public.game_results;
create policy "players record their own results"
  on public.game_results for insert
  to authenticated
  with check (auth.uid() = user_id);

revoke all on public.game_results from anon, authenticated;
grant select, insert on public.game_results to authenticated;
