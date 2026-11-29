alter table public.profiles add column if not exists username text;

alter table public.profiles drop constraint if exists profiles_username_format;
alter table public.profiles
  add constraint profiles_username_format check (username is null or username ~ '^[a-z0-9_.]{3,20}$');

create unique index if not exists profiles_username_key on public.profiles (username);
create index if not exists profiles_display_name_idx on public.profiles (lower(display_name));

drop policy if exists "Read own profile" on public.profiles;
drop policy if exists "Profiles are public" on public.profiles;
create policy "Profiles are public" on public.profiles
  for select to anon, authenticated using (true);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_not_self check (follower_id <> following_id)
);

create index if not exists follows_following_idx on public.follows (following_id);

alter table public.follows enable row level security;

drop policy if exists "Follows are public" on public.follows;
create policy "Follows are public" on public.follows
  for select to anon, authenticated using (true);

drop policy if exists "Follow as yourself" on public.follows;
create policy "Follow as yourself" on public.follows
  for insert to authenticated with check ((select auth.uid()) = follower_id);

drop policy if exists "Unfollow or remove a follower" on public.follows;
create policy "Unfollow or remove a follower" on public.follows
  for delete to authenticated using ((select auth.uid()) in (follower_id, following_id));

revoke update on public.follows from anon, authenticated;

create or replace function public.are_friends(a uuid, b uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.follows where follower_id = a and following_id = b)
     and exists (select 1 from public.follows where follower_id = b and following_id = a);
$$;

create table if not exists public.shares (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  item jsonb not null,
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint shares_not_self check (sender_id <> recipient_id),
  constraint shares_item_size check (pg_column_size(item) < 20000)
);

create index if not exists shares_recipient_idx on public.shares (recipient_id, created_at desc);
create index if not exists shares_sender_idx on public.shares (sender_id, created_at desc);

alter table public.shares enable row level security;

drop policy if exists "See shares you sent or got" on public.shares;
create policy "See shares you sent or got" on public.shares
  for select to authenticated using ((select auth.uid()) in (sender_id, recipient_id));

drop policy if exists "Send to friends only" on public.shares;
create policy "Send to friends only" on public.shares
  for insert to authenticated
  with check ((select auth.uid()) = sender_id and public.are_friends(sender_id, recipient_id));

drop policy if exists "Mark your shares read" on public.shares;
create policy "Mark your shares read" on public.shares
  for update to authenticated
  using ((select auth.uid()) = recipient_id) with check ((select auth.uid()) = recipient_id);

drop policy if exists "Delete shares you sent or got" on public.shares;
create policy "Delete shares you sent or got" on public.shares
  for delete to authenticated using ((select auth.uid()) in (sender_id, recipient_id));

revoke update on public.shares from anon, authenticated;
grant update (read_at) on public.shares to authenticated;
revoke all on public.shares from anon;

create or replace function public.limit_shares()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.shares where sender_id = new.sender_id and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many shares. Try again later.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists shares_rate_limit on public.shares;
create trigger shares_rate_limit
  before insert on public.shares
  for each row execute procedure public.limit_shares();
