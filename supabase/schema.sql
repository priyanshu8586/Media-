-- MediaVault database schema
-- Run in the Supabase SQL editor (or `supabase db push`). Safe to re-run.

create extension if not exists "pgcrypto";

/* ------------------------------------------------------------------ *
 * profiles: one row per user, holds settings
 * ------------------------------------------------------------------ */
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text check (char_length(display_name) <= 60),
  theme         text not null default 'system' check (theme in ('dark', 'light', 'system')),
  save_history  boolean not null default true,
  created_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- Create a profile automatically when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

/* ------------------------------------------------------------------ *
 * media_history: activity + saved media metadata
 * ------------------------------------------------------------------ */
create table if not exists public.media_history (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  platform         text not null check (platform in ('youtube', 'instagram', 'facebook', 'pinterest')),
  action           text not null check (action in ('analyzed', 'downloaded')),
  source_url       text not null check (char_length(source_url) <= 2048),
  title            text not null check (char_length(title) <= 300),
  creator          text check (char_length(creator) <= 200),
  duration_seconds integer check (duration_seconds >= 0),
  thumbnail_url    text check (char_length(thumbnail_url) <= 2048),
  format_label     text not null default '' check (char_length(format_label) <= 100),
  created_at       timestamptz not null default now()
);

create index if not exists media_history_user_created_idx
  on public.media_history (user_id, created_at desc);

alter table public.media_history enable row level security;

drop policy if exists "history_select_own" on public.media_history;
create policy "history_select_own" on public.media_history
  for select using (auth.uid() = user_id);

drop policy if exists "history_insert_own" on public.media_history;
create policy "history_insert_own" on public.media_history
  for insert with check (auth.uid() = user_id);

drop policy if exists "history_delete_own" on public.media_history;
create policy "history_delete_own" on public.media_history
  for delete using (auth.uid() = user_id);

/* ------------------------------------------------------------------ *
 * contact_messages: written only by the server (service role)
 * RLS is enabled with no policies, so anon/authenticated users cannot read or write.
 * ------------------------------------------------------------------ */
create table if not exists public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  email       text not null check (char_length(email) <= 160),
  message     text not null check (char_length(message) between 10 and 2000),
  created_at  timestamptz not null default now()
);
alter table public.contact_messages enable row level security;

/* ------------------------------------------------------------------ *
 * rate_limits: fixed-window counters keyed by hashed client id
 * No raw IP addresses are stored; keys are salted HMACs.
 * ------------------------------------------------------------------ */
create table if not exists public.rate_limits (
  key           text primary key,
  window_start  timestamptz not null default now(),
  count         integer not null default 0
);
alter table public.rate_limits enable row level security;

create or replace function public.check_rate_limit(
  p_key text,
  p_max integer,
  p_window_seconds integer
)
returns table (allowed boolean, remaining integer, retry_after integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_count integer;
  v_start timestamptz;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, v_now, 1)
  on conflict (key) do update
    set count = case
          when r.window_start + make_interval(secs => p_window_seconds) <= v_now then 1
          else r.count + 1
        end,
        window_start = case
          when r.window_start + make_interval(secs => p_window_seconds) <= v_now then v_now
          else r.window_start
        end
  returning r.count, r.window_start into v_count, v_start;

  -- Opportunistic cleanup of stale keys.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < v_now - interval '1 day';
  end if;

  allowed := v_count <= p_max;
  remaining := greatest(p_max - v_count, 0);
  retry_after := case
    when v_count <= p_max then 0
    else greatest(1, ceil(extract(epoch from (v_start + make_interval(secs => p_window_seconds) - v_now)))::integer)
  end;
  return next;
end;
$$;

-- Only the server (service role) may call the limiter.
revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- handle_new_user() runs only as a trigger; it must not be callable through the API.
revoke all on function public.handle_new_user() from public, anon, authenticated;
