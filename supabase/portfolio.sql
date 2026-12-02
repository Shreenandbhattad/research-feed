create table if not exists public.saves (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  item_id text not null,
  title text not null,
  topics text[] not null default '{}',
  item jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id),
  constraint saves_item_id_length check (char_length(item_id) between 1 and 200),
  constraint saves_title_length check (char_length(title) between 1 and 400),
  constraint saves_topics_count check (cardinality(topics) <= 8),
  constraint saves_item_size check (pg_column_size(item) < 20000)
);

create index if not exists saves_user_created_idx on public.saves (user_id, created_at desc);

alter table public.saves enable row level security;

drop policy if exists "See your own and friends' saves" on public.saves;
create policy "See your own and friends' saves" on public.saves
  for select to authenticated using (
    (select auth.uid()) = user_id
    or (
      public.are_friends((select auth.uid()), user_id)
      and exists (select 1 from public.profiles p where p.id = user_id and p.share_likes)
    )
  );

drop policy if exists "Save as yourself" on public.saves;
create policy "Save as yourself" on public.saves
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Unsave as yourself" on public.saves;
create policy "Unsave as yourself" on public.saves
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke update on public.saves from anon, authenticated;
revoke all on public.saves from anon;

create table if not exists public.interests (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  topics text[] not null default '{}',
  updated_at timestamptz not null default now(),
  constraint interests_topics_count check (cardinality(topics) <= 10)
);

alter table public.interests enable row level security;

drop policy if exists "See your own and friends' interests" on public.interests;
create policy "See your own and friends' interests" on public.interests
  for select to authenticated using (
    (select auth.uid()) = user_id
    or (
      public.are_friends((select auth.uid()), user_id)
      and exists (select 1 from public.profiles p where p.id = user_id and p.share_likes)
    )
  );

drop policy if exists "Set your own interests" on public.interests;
create policy "Set your own interests" on public.interests
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Update your own interests" on public.interests;
create policy "Update your own interests" on public.interests
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Clear your own interests" on public.interests;
create policy "Clear your own interests" on public.interests
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.interests from anon;
