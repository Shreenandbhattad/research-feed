create table if not exists public.invites (
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  email_hash text not null,
  created_at timestamptz not null default now(),
  primary key (inviter_id, email_hash),
  constraint invites_hash_format check (email_hash ~ '^[0-9a-f]{64}$')
);

create index if not exists invites_inviter_created_idx on public.invites (inviter_id, created_at desc);

alter table public.invites enable row level security;

revoke all on public.invites from anon, authenticated;
