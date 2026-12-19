-- Run after social.sql and friend-likes.sql. No change to portfolio or likes table access.
begin;

alter table public.profiles
  add column if not exists share_likes_with_followers boolean not null default false;

-- Followers only need the post ID and public byline to annotate a post already in their feed.
-- Never return saved posts, interests, private notes, or the full stored post.
create or replace function public.following_feed_likes()
returns table (item_id text, id uuid, username text, display_name text, avatar_url text, created_at timestamptz)
language sql stable security definer
set search_path = ''
as $$
  select l.item_id, p.id, p.username, p.display_name, p.avatar_url, l.created_at
  from public.follows f
  join public.profiles p on p.id = f.following_id
  join public.likes l on l.user_id = p.id
  where f.follower_id = (select auth.uid())
    and p.share_likes_with_followers
    and p.id <> f.follower_id
  order by l.created_at desc, p.id, l.item_id
  limit 400;
$$;

revoke all on function public.following_feed_likes() from public, anon;
grant execute on function public.following_feed_likes() to authenticated;

commit;
