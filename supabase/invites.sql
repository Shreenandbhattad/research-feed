create table if not exists public.invites (
  inviter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  email_hash text not null,
  created_at timestamptz not null default now(),
  primary key (inviter_id, email_hash),
  constraint invites_hash_format check (email_hash ~ '^[0-9a-f]{64}$')
);

create index if not exists invites_inviter_created_idx on public.invites (inviter_id, created_at desc);

alter table public.invites enable row level security;

revoke all on public.invites from anon;
revoke update on public.invites from authenticated;

drop policy if exists "See your own invites" on public.invites;
create policy "See your own invites" on public.invites
  for select to authenticated using ((select auth.uid()) = inviter_id);

drop policy if exists "Invite as yourself" on public.invites;
create policy "Invite as yourself" on public.invites
  for insert to authenticated with check ((select auth.uid()) = inviter_id);

drop policy if exists "Withdraw your own invites" on public.invites;
create policy "Withdraw your own invites" on public.invites
  for delete to authenticated using ((select auth.uid()) = inviter_id);

create or replace function public.limit_invites()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.invites where inviter_id = new.inviter_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can send 5 invites a day. Try again tomorrow.';
  end if;
  return new;
end;
$$;

drop trigger if exists invites_limit on public.invites;
create trigger invites_limit before insert on public.invites
  for each row execute function public.limit_invites();
