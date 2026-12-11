-- Store compliance: in-app account deletion (Apple 5.1.1(v), Google Play account
-- deletion policy) and user-generated content moderation (Apple 1.2, Google UGC policy).

-- 1. Account deletion -------------------------------------------------------
-- Deleting the auth.users row cascades to public.profiles and from there to every
-- table that references profiles (posts, comments, likes, follows, messages, runs...).
-- Storage files under "<uid>/" are removed by the client before calling this.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 2. Blocking ---------------------------------------------------------------
create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.user_blocks enable row level security;
grant select, insert, delete on public.user_blocks to authenticated;

create policy "users read own blocks" on public.user_blocks for select using (auth.uid() = blocker_id or public.is_admin());
create policy "users create own blocks" on public.user_blocks for insert with check (auth.uid() = blocker_id);
create policy "users remove own blocks" on public.user_blocks for delete using (auth.uid() = blocker_id);

-- True when either user has blocked the other.
create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

grant execute on function public.is_blocked_between(uuid, uuid) to authenticated;

-- A blocked user can no longer send direct messages to the person who blocked them
-- (and vice versa).
drop policy if exists "users send direct messages" on public.direct_messages;
create policy "users send direct messages" on public.direct_messages for insert with check (
  auth.uid() = sender_id and not public.is_blocked_between(sender_id, recipient_id)
);

-- Blocking also removes the follow relationship in both directions.
create or replace function public.user_blocks_remove_follows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.follows
  where (follower_id = new.blocker_id and following_id = new.blocked_id)
     or (follower_id = new.blocked_id and following_id = new.blocker_id);
  return new;
end;
$$;

drop trigger if exists user_blocks_remove_follows on public.user_blocks;
create trigger user_blocks_remove_follows
after insert on public.user_blocks
for each row execute function public.user_blocks_remove_follows();

-- 3. Reports ----------------------------------------------------------------
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment', 'message', 'user')),
  target_id text not null,
  reason text not null check (reason in ('spam', 'harassment', 'hate', 'sexual', 'violence', 'other')),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'reviewed', 'actioned', 'dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists content_reports_status_idx on public.content_reports(status, created_at desc);

alter table public.content_reports enable row level security;
grant select, insert, update on public.content_reports to authenticated;

create policy "users file reports" on public.content_reports for insert with check (auth.uid() = reporter_id);
create policy "users read own reports" on public.content_reports for select using (auth.uid() = reporter_id or public.is_admin());
create policy "admins review reports" on public.content_reports for update using (public.is_admin()) with check (public.is_admin());

-- Admins must be able to remove objectionable posts (comments already allow admins).
drop policy if exists "admins delete posts" on public.posts;
create policy "admins delete posts" on public.posts for delete using (public.is_admin());
