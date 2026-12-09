-- Run once in Supabase SQL Editor, or use supabase db push.
create table if not exists public.processing_history (
  id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
  tool text not null check (tool in ('images','video','fonts','audio','pdf','archives','svg','data')),
  name text not null check (length(name)<=255), input_bytes bigint not null check(input_bytes>=0),
  output_bytes bigint not null check(output_bytes>=0), created_at timestamptz not null default now()
);
create table if not exists public.presets (
  id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
  tool text not null check (tool in ('images','video','fonts','audio','pdf','archives','svg','data')),
  name text not null check (length(name) between 1 and 100), options jsonb not null check(jsonb_typeof(options)='object' and octet_length(options::text)<=8192), created_at timestamptz not null default now()
);
create index if not exists filelab_history_owner_date on public.processing_history(user_id,created_at desc);
create index if not exists filelab_presets_owner on public.presets(user_id);
alter table public.processing_history enable row level security;
alter table public.presets enable row level security;
drop policy if exists history_owner on public.processing_history;
create policy history_owner on public.processing_history for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists presets_owner on public.presets;
create policy presets_owner on public.presets for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
revoke all on public.processing_history, public.presets from anon;
grant select,insert,update,delete on public.processing_history, public.presets to authenticated;
-- Server-side aggregation: no transfer of the complete history to the browser.
create or replace function public.filelab_stats()
returns table(total_files bigint,input_bytes bigint,output_bytes bigint)
language sql stable security invoker set search_path = '' as $$
 select count(*), coalesce(sum(h.input_bytes),0)::bigint,coalesce(sum(h.output_bytes),0)::bigint
 from public.processing_history h where h.user_id=(select auth.uid());
$$;
revoke all on function public.filelab_stats() from public,anon;
grant execute on function public.filelab_stats() to authenticated;
