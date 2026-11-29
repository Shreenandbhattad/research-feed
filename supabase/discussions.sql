create table if not exists public.discussion_items (
  item_id text primary key check (char_length(item_id) between 1 and 200),
  item jsonb not null,
  comment_count integer not null default 0,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint discussion_items_size check (pg_column_size(item) < 20000),
  constraint discussion_items_id_matches check (item ->> 'id' = item_id)
);

alter table public.discussion_items enable row level security;

drop policy if exists "Discussed items are public" on public.discussion_items;
create policy "Discussed items are public" on public.discussion_items
  for select to anon, authenticated using (true);

drop policy if exists "Signed in users add items" on public.discussion_items;
create policy "Signed in users add items" on public.discussion_items
  for insert to authenticated with check (comment_count = 0);

revoke update, delete on public.discussion_items from anon, authenticated;

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  item_id text not null references public.discussion_items (item_id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null default 'comment'
    check (kind in ('comment', 'question', 'critique', 'insight', 'replication', 'resource')),
  body text not null check (char_length(btrim(body)) between 1 and 10000),
  depth smallint not null default 0,
  score integer not null default 0,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz
);

create index if not exists comments_item_idx on public.comments (item_id, created_at);
create index if not exists comments_parent_idx on public.comments (parent_id);
create index if not exists comments_author_idx on public.comments (author_id, created_at desc);

alter table public.comments enable row level security;

drop policy if exists "Comments are public" on public.comments;
create policy "Comments are public" on public.comments
  for select to anon, authenticated using (true);

drop policy if exists "Comment as yourself" on public.comments;
create policy "Comment as yourself" on public.comments
  for insert to authenticated with check ((select auth.uid()) = author_id);

drop policy if exists "Edit your own comments" on public.comments;
create policy "Edit your own comments" on public.comments
  for update to authenticated
  using ((select auth.uid()) = author_id and deleted_at is null)
  with check ((select auth.uid()) = author_id);

revoke update, delete on public.comments from anon, authenticated;
grant update (body, kind, deleted_at) on public.comments to authenticated;

create or replace function public.prepare_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  parent record;
begin
  new.score := 0;
  new.created_at := now();
  new.edited_at := null;
  new.deleted_at := null;
  new.body := btrim(new.body);
  if new.parent_id is null then
    new.depth := 0;
  else
    select item_id, depth, deleted_at into parent from public.comments where id = new.parent_id;
    if not found then
      raise exception 'The comment you replied to is gone.' using errcode = 'P0001';
    end if;
    if parent.item_id <> new.item_id then
      raise exception 'Replies must stay in the same discussion.' using errcode = 'P0001';
    end if;
    if parent.deleted_at is not null then
      raise exception 'You cannot reply to a deleted comment.' using errcode = 'P0001';
    end if;
    if parent.depth >= 10 then
      raise exception 'This thread is too deep. Reply higher up.' using errcode = 'P0001';
    end if;
    new.depth := parent.depth + 1;
  end if;
  if (select count(*) from public.comments where author_id = new.author_id and created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'You are posting too fast. Wait a few minutes.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists comments_prepare on public.comments;
create trigger comments_prepare
  before insert on public.comments
  for each row execute procedure public.prepare_comment();

create or replace function public.edit_comment()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    new.deleted_at := now();
    new.body := '[deleted]';
    new.kind := 'comment';
    return new;
  end if;
  new.body := btrim(new.body);
  if new.body is distinct from old.body or new.kind is distinct from old.kind then
    new.edited_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists comments_edit on public.comments;
create trigger comments_edit
  before update on public.comments
  for each row execute procedure public.edit_comment();

create or replace function public.count_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.discussion_items
     set comment_count = comment_count + 1, last_activity_at = now()
   where item_id = new.item_id;
  return new;
end;
$$;

drop trigger if exists comments_count on public.comments;
create trigger comments_count
  after insert on public.comments
  for each row execute procedure public.count_comment();

create table if not exists public.comment_votes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

alter table public.comment_votes enable row level security;

drop policy if exists "See your own votes" on public.comment_votes;
create policy "See your own votes" on public.comment_votes
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Vote as yourself" on public.comment_votes;
create policy "Vote as yourself" on public.comment_votes
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Change your vote" on public.comment_votes;
create policy "Change your vote" on public.comment_votes
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Remove your vote" on public.comment_votes;
create policy "Remove your vote" on public.comment_votes
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke update on public.comment_votes from anon, authenticated;
grant update (value) on public.comment_votes to authenticated;
revoke all on public.comment_votes from anon;

create or replace function public.tally_vote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.comments set score = score + new.value where id = new.comment_id;
  elsif tg_op = 'UPDATE' then
    update public.comments set score = score - old.value + new.value where id = new.comment_id;
  elsif tg_op = 'DELETE' then
    update public.comments set score = score - old.value where id = old.comment_id;
  end if;
  return null;
end;
$$;

drop trigger if exists comment_votes_tally on public.comment_votes;
create trigger comment_votes_tally
  after insert or update or delete on public.comment_votes
  for each row execute procedure public.tally_vote();
