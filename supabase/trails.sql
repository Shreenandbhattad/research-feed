-- Apply once after studio.sql. Existing public reels keep their visibility.
begin;
create table if not exists public.reading_items (
  id text primary key,
  url text unique not null check (url like 'https://%'),
  title text not null,
  summary text not null,
  publisher text not null,
  byline text,
  published_at timestamptz not null,
  topics text[] not null default '{}',
  kind text not null check (kind in ('newsletter','article'))
);
create index if not exists reading_date_idx on public.reading_items(published_at desc);
alter table public.reading_items enable row level security;
revoke all on public.reading_items from anon, authenticated;
grant select on public.reading_items to anon, authenticated;
grant select, insert, update on public.reading_items to service_role;
drop policy if exists "Read published articles" on public.reading_items;
create policy "Read published articles" on public.reading_items for select to anon, authenticated using (true);

alter table public.video_jobs add column if not exists review jsonb;
alter table public.video_jobs add column if not exists revision integer not null default 0;
alter table public.video_jobs add column if not exists reviewed_at timestamptz;

-- Only the service role can schedule production batches. Reader requests keep their own quota.
alter table public.video_jobs add column if not exists automated boolean not null default false;
alter table public.video_jobs add column if not exists editorial_hook text;
create unique index if not exists video_jobs_auto_source_idx on public.video_jobs(source_url) where automated;
create index if not exists video_jobs_link_idx on public.video_jobs(source_url) where kind='link';

create or replace function public.limit_video_jobs()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.automated then
    if current_user <> 'service_role' or new.kind <> 'link' then raise exception 'Worker only'; end if;
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if (select count(*) from public.video_jobs where user_id = new.user_id and not automated
      and created_at > now() - interval '1 day') >= 3 then
    raise exception 'You can request 3 reels a day. Try again tomorrow.';
  end if;
  if (select count(*) from public.video_jobs where user_id = new.user_id and not automated
      and status in ('queued', 'working')) >= 2 then
    raise exception 'Two of your reels are already being made. Wait for one to finish.';
  end if;
  return new;
end;
$$;

-- One transaction per refresh prevents concurrent schedules spending the same daily allowance.
create or replace function public.queue_trail_batch(editor uuid, stories jsonb, daily_limit integer)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  remaining integer;
  story jsonb;
  added integer := 0;
begin
  if daily_limit is null or daily_limit not between 1 and 24 then raise exception 'Invalid draft limit'; end if;
  perform pg_advisory_xact_lock(hashtextextended('studio-automation', 0));
  select least(6, daily_limit - count(*)) into remaining from public.video_jobs
    where automated and created_at >= (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC');
  -- Avoid piling new work onto an unfinished batch.
  if remaining <= 0 or exists (select 1 from public.video_jobs where automated and status in ('queued','working'))
    then return 0; end if;
  for story in select value from jsonb_array_elements(stories) loop
    exit when added >= remaining;
    if exists (select 1 from public.video_jobs where kind='link' and source_url=story->>'url') then continue; end if;
    insert into public.video_jobs (user_id, kind, source_url, title, automated, editorial_hook)
      values (editor, 'link', story->>'url', left(story->>'title',300), true, left(story->>'hook',100))
      on conflict do nothing;
    if found then added := added + 1; end if;
  end loop;
  return added;
end;
$$;
revoke all on function public.queue_trail_batch(uuid,jsonb,integer) from public, anon, authenticated;
grant execute on function public.queue_trail_batch(uuid,jsonb,integer) to service_role;

-- These fields belong to the worker and the review functions, never a job insert.
revoke insert on public.video_jobs from authenticated;
grant insert (kind, source_url, title, pdf_path) on public.video_jobs to authenticated;

create or replace function public.review_reel(job_id uuid, expected_revision integer, edits jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  job public.video_jobs;
  idx integer;
  line text;
  heading text;
  photo text;
  highlight text;
  plan jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  select * into job from public.video_jobs where id = job_id and user_id = auth.uid()
    and kind = 'link' and status = 'done' and not is_public and revision = expected_revision
    and review is not null and video_url is not null for update;
  if not found then raise exception 'This draft changed. Refresh Studio.'; end if;
  if edits is null then
    update public.video_jobs set is_public = true, reviewed_at = now(), updated_at = now(),
      review = null, error = null where id = job_id;
    return;
  end if;
  if job.revision >= 3 then raise exception 'Revision limit reached.'; end if;
  if (select count(*) from public.video_jobs where user_id = auth.uid() and not automated and status in ('queued','working')) >= 2
    then raise exception 'Wait for a reel to finish first.'; end if;
  plan := job.review->'plan';
  if jsonb_typeof(edits->'headings') is distinct from 'array'
     or jsonb_array_length(edits->'headings') is distinct from jsonb_array_length(plan->'beats')
     or jsonb_typeof(edits->'lines') is distinct from 'array'
     or jsonb_array_length(edits->'lines') is distinct from jsonb_array_length(plan->'beats')
     or length(trim(coalesce(edits->>'summary',''))) not between 1 and 1000
     or length(trim(coalesce(edits->>'details',''))) not between 1 and 4000
    then raise exception 'Check the summary and narration.'; end if;
  for idx in 0..jsonb_array_length(plan->'beats')-1 loop
    line := trim(edits->'lines'->>idx);
    if length(coalesce(line,'')) not between 1 and 500 then raise exception 'Check each narration line.'; end if;
    heading := trim(edits->'headings'->>idx);
    if length(coalesce(heading,'')) not between 1 and 48 then raise exception 'Check each heading.'; end if;
    plan := jsonb_set(plan, array['beats',idx::text,'visual','heading'], to_jsonb(heading));
    plan := jsonb_set(plan, array['beats',idx::text,'say'], to_jsonb(line));
    if plan->>'article' = 'true' then
      photo := trim(edits->'photos'->>idx);
      highlight := trim(edits->'tags'->>idx);
      if coalesce(photo,'') !~ '^[a-zA-Z0-9_][a-zA-Z0-9_ .''-]{0,55}$'
         or length(coalesce(highlight,'')) not between 1 and 24
        then raise exception 'Check the photo subjects and highlights.'; end if;
      plan := jsonb_set(plan, array['beats',idx::text,'visual','photo'], to_jsonb(photo));
      plan := jsonb_set(plan, array['beats',idx::text,'visual','focus'], to_jsonb(highlight));
    end if;
  end loop;
  plan := plan || jsonb_build_object('summary', edits->>'summary', 'details', edits->>'details');
  update public.video_jobs set status = 'queued', updated_at = now(), error = null,
    review = jsonb_set(review, '{pending}', plan), revision = revision + 1 where id = job_id;
end;
$$;
revoke all on function public.review_reel(uuid,integer,jsonb) from public, anon;
grant execute on function public.review_reel(uuid,integer,jsonb) to authenticated;
commit;
