alter table public.profiles add column if not exists share_likes boolean not null default true;

create table if not exists public.likes (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  item_id text not null,
  title text not null,
  topics text[] not null default '{}',
  item jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id),
  constraint likes_item_id_length check (char_length(item_id) between 1 and 200),
  constraint likes_title_length check (char_length(title) between 1 and 400),
  constraint likes_topics_count check (cardinality(topics) <= 8),
  constraint likes_item_size check (pg_column_size(item) < 20000)
);

create index if not exists likes_user_created_idx on public.likes (user_id, created_at desc);

alter table public.likes enable row level security;

drop policy if exists "See your own and friends' likes" on public.likes;
create policy "See your own and friends' likes" on public.likes
  for select to authenticated using (
    (select auth.uid()) = user_id
    or (
      public.are_friends((select auth.uid()), user_id)
      and exists (select 1 from public.profiles p where p.id = user_id and p.share_likes)
    )
  );

drop policy if exists "Like as yourself" on public.likes;
create policy "Like as yourself" on public.likes
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Unlike as yourself" on public.likes;
create policy "Unlike as yourself" on public.likes
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke update on public.likes from anon, authenticated;
revoke all on public.likes from anon;

create or replace function public.limit_likes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.likes where user_id = new.user_id) >= 2000 then
    raise exception 'You have liked the most posts we can keep. Unlike a few first.';
  end if;
  return new;
end;
$$;

drop trigger if exists likes_limit on public.likes;
create trigger likes_limit before insert on public.likes
  for each row execute function public.limit_likes();
