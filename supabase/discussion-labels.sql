alter table public.comments drop constraint if exists comments_kind_check;

update public.comments set kind = 'take' where kind in ('critique', 'insight');
update public.comments set kind = 'evidence' where kind in ('replication', 'resource');

alter table public.comments
  add constraint comments_kind_check check (kind in ('comment', 'question', 'evidence', 'take'));
