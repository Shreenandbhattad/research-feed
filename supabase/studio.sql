create table if not exists public.video_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null,
  source_url text,
  pdf_path text,
  title text,
  status text not null default 'queued',
  error text,
  video_url text,
  poster_url text,
  captions_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint video_jobs_kind check (kind in ('link', 'pdf')),
  constraint video_jobs_status check (status in ('queued', 'working', 'done', 'failed')),
  constraint video_jobs_source check (
    (kind = 'link' and source_url is not null and char_length(source_url) between 8 and 500 and source_url ~ '^https?://')
    or (kind = 'pdf' and pdf_path is not null and char_length(pdf_path) between 1 and 300)
  ),
  constraint video_jobs_title_length check (title is null or char_length(title) <= 300),
  constraint video_jobs_error_length check (error is null or char_length(error) <= 500)
);

alter table public.video_jobs add column if not exists audio_url text;
alter table public.video_jobs add column if not exists article_url text;
alter table public.video_jobs add column if not exists paper jsonb;
alter table public.video_jobs add column if not exists is_public boolean not null default false;

create index if not exists video_jobs_user_created_idx on public.video_jobs (user_id, created_at desc);
create index if not exists video_jobs_queue_idx on public.video_jobs (created_at) where status = 'queued';

alter table public.video_jobs enable row level security;

drop policy if exists "See your own video jobs" on public.video_jobs;
create policy "See your own video jobs" on public.video_jobs
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Request a video as yourself" on public.video_jobs;
create policy "Request a video as yourself" on public.video_jobs
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and status = 'queued'
    and error is null and video_url is null and poster_url is null and captions_url is null
    and audio_url is null and article_url is null and paper is null and not is_public
    and (pdf_path is null or pdf_path like ((select auth.uid())::text || '/%'))
  );

drop policy if exists "Remove your own video jobs" on public.video_jobs;
create policy "Remove your own video jobs" on public.video_jobs
  for delete to authenticated using ((select auth.uid()) = user_id and status <> 'working');

revoke update on public.video_jobs from anon, authenticated;
revoke all on public.video_jobs from anon;

create or replace function public.limit_video_jobs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.video_jobs where user_id = new.user_id and created_at > now() - interval '1 day') >= 3 then
    raise exception 'You can request 3 reels a day. Try again tomorrow.';
  end if;
  if (select count(*) from public.video_jobs where user_id = new.user_id and status in ('queued', 'working')) >= 2 then
    raise exception 'Two of your reels are already being made. Wait for one to finish.';
  end if;
  return new;
end;
$$;

drop trigger if exists video_jobs_limit on public.video_jobs;
create trigger video_jobs_limit before insert on public.video_jobs
  for each row execute function public.limit_video_jobs();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('paper-uploads', 'paper-uploads', false, 20971520, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 20971520, allowed_mime_types = array['application/pdf'];

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-reels', 'studio-reels', true, 104857600, array['video/mp4', 'image/jpeg', 'text/vtt', 'audio/mpeg', 'text/markdown'])
on conflict (id) do update set public = true, allowed_mime_types = array['video/mp4', 'image/jpeg', 'text/vtt', 'audio/mpeg', 'text/markdown'];

drop policy if exists "Upload your own papers" on storage.objects;
create policy "Upload your own papers" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'paper-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Read your own papers" on storage.objects;
create policy "Read your own papers" on storage.objects
  for select to authenticated using (
    bucket_id = 'paper-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Delete your own papers" on storage.objects;
create policy "Delete your own papers" on storage.objects
  for delete to authenticated using (
    bucket_id = 'paper-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create or replace view public.public_reels as
  select id, updated_at as published_at, source_url, video_url, poster_url, captions_url, audio_url, article_url, paper
  from public.video_jobs
  where status = 'done' and is_public and kind = 'link'
    and video_url is not null and audio_url is not null and article_url is not null and paper is not null;

revoke all on public.public_reels from anon, authenticated;
grant select on public.public_reels to anon, authenticated;
