create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Read own profile" on public.profiles;
create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "Create own profile" on public.profiles;
create policy "Create own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)), 60),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.libraries (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{"liked": {}, "saved": {}, "hidden": []}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint libraries_size check (pg_column_size(data) < 2000000)
);

alter table public.libraries enable row level security;

drop policy if exists "Read own library" on public.libraries;
create policy "Read own library" on public.libraries
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Create own library" on public.libraries;
create policy "Create own library" on public.libraries
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Update own library" on public.libraries;
create policy "Update own library" on public.libraries
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
