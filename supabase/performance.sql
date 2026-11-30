create extension if not exists pg_trgm with schema extensions;

create index if not exists profiles_username_trgm
  on public.profiles using gin (username extensions.gin_trgm_ops);

create index if not exists profiles_display_name_trgm
  on public.profiles using gin (display_name extensions.gin_trgm_ops);

create index if not exists follows_follower_created_idx on public.follows (follower_id, created_at desc);
create index if not exists follows_following_created_idx on public.follows (following_id, created_at desc);
create index if not exists shares_unread_idx on public.shares (recipient_id) where read_at is null;
create index if not exists comments_item_score_idx on public.comments (item_id, score desc);

create or replace function public.friends_of(person uuid)
returns table (id uuid, username text, display_name text, avatar_url text)
language sql
stable
set search_path = ''
as $$
  select p.id, p.username, p.display_name, p.avatar_url
  from public.follows mine
  join public.follows theirs
    on theirs.follower_id = mine.following_id
   and theirs.following_id = mine.follower_id
  join public.profiles p on p.id = mine.following_id
  where mine.follower_id = person
  order by p.display_name nulls last
  limit 1000;
$$;

grant execute on function public.friends_of(uuid) to anon, authenticated;
