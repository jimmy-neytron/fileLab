-- Additive migration. Requires 202612100001_telegram.sql. No existing data is deleted.
begin;
create table public.filelab_support_tickets (
 id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
 category text not null check(category in ('payment','technical','account','feedback','other')),
 subject text not null check(char_length(btrim(subject)) between 3 and 120),
 status text not null default 'open' check(status in ('open','waiting_user','resolved')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.filelab_support_messages (
 id uuid primary key, ticket_id uuid not null references public.filelab_support_tickets(id) on delete cascade,
 author_id uuid references auth.users(id) on delete set null,
 author_role text not null check(author_role in ('user','support')),
 body text not null check(char_length(btrim(body)) between 1 and 4000),
 created_at timestamptz not null default now()
);
create index support_owner_updated_idx on public.filelab_support_tickets(user_id,updated_at desc,id desc);
create index support_status_updated_idx on public.filelab_support_tickets(status,updated_at desc,id desc);
create index support_message_ticket_idx on public.filelab_support_messages(ticket_id,created_at,id);
alter table public.filelab_support_tickets enable row level security;
alter table public.filelab_support_messages enable row level security;
revoke all on public.filelab_support_tickets, public.filelab_support_messages from public,anon,authenticated;
grant select,insert,update,delete on public.filelab_support_tickets, public.filelab_support_messages to service_role;
-- Single transaction, serializes writes for each owner, with idempotent client request IDs.
-- p_staff is trusted ONLY because execute is granted exclusively to service_role.
create function public.filelab_support_write(p_actor uuid,p_staff boolean,p_action text,p_ticket uuid,p_request uuid,p_category text default null,p_subject text default null,p_body text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare t public.filelab_support_tickets; m public.filelab_support_messages; owner uuid; fresh boolean:=false;
begin
 if p_actor is null or p_staff is null or p_ticket is null or p_action is null or p_action not in ('create','reply','resolve','reopen') then raise exception 'invalid_request'; end if;
 if p_action='create' then
  if p_staff or p_request is null or p_category is null or p_category not in ('payment','technical','account','feedback','other') or p_subject is null or char_length(btrim(p_subject)) not between 3 and 120 or p_body is null or char_length(btrim(p_body)) not between 1 and 4000 then raise exception 'invalid_request'; end if;
  owner:=p_actor;
 else
  select user_id into owner from public.filelab_support_tickets where id=p_ticket and (p_staff or user_id=p_actor);
  if not found then raise exception 'ticket_not_found'; end if;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('support:'||owner::text,0));
 if p_action='create' then
  select * into t from public.filelab_support_tickets where id=p_ticket;
  if found then
   if t.user_id<>p_actor or t.subject<>btrim(p_subject) or t.category<>p_category or not exists(select 1 from public.filelab_support_messages where id=p_request and ticket_id=p_ticket and author_id=p_actor and body=btrim(p_body)) then raise exception 'invalid_request'; end if;
   return jsonb_build_object('id',t.id,'owner',t.user_id,'fresh',false);
  end if;
  if (select count(*) from public.filelab_support_tickets where user_id=owner and status<>'resolved')>=10 or (select count(*) from public.filelab_support_tickets where user_id=owner and created_at>now()-interval '24 hours')>=10 then raise exception 'ticket_limit'; end if;
  insert into public.filelab_support_tickets(id,user_id,category,subject) values(p_ticket,owner,p_category,btrim(p_subject));
  insert into public.filelab_support_messages(id,ticket_id,author_id,author_role,body,created_at) values(p_request,p_ticket,p_actor,'user',btrim(p_body),clock_timestamp()); fresh:=true;
 else
  select * into t from public.filelab_support_tickets where id=p_ticket and (p_staff or user_id=p_actor) for update;
  if not found then raise exception 'ticket_not_found'; end if;
  if p_action='reply' then
   if p_request is null or p_body is null or char_length(btrim(p_body)) not between 1 and 4000 then raise exception 'invalid_request'; end if;
   select * into m from public.filelab_support_messages where id=p_request;
   if found then
    if m.ticket_id<>p_ticket or m.author_id is distinct from p_actor or m.body<>btrim(p_body) or m.author_role<>(case when p_staff then 'support' else 'user' end) then raise exception 'invalid_request'; end if;
    return jsonb_build_object('id',p_ticket,'owner',owner,'fresh',false);
   end if;
   if t.status='resolved' then raise exception 'ticket_resolved'; end if;
   if (select count(*) from public.filelab_support_messages where ticket_id=p_ticket)>=200 then raise exception 'message_limit'; end if;
   insert into public.filelab_support_messages(id,ticket_id,author_id,author_role,body,created_at) values(p_request,p_ticket,p_actor,case when p_staff then 'support' else 'user' end,btrim(p_body),clock_timestamp());
   update public.filelab_support_tickets set status=case when p_staff then 'waiting_user' else 'open' end,updated_at=clock_timestamp() where id=p_ticket; fresh:=true;
  elsif p_action='resolve' then
   update public.filelab_support_tickets set status='resolved',updated_at=clock_timestamp() where id=p_ticket and status<>'resolved';
  elsif p_action='reopen' and t.status='resolved' then
   if (select count(*) from public.filelab_support_tickets where user_id=owner and status<>'resolved')>=10 then raise exception 'ticket_limit'; end if;
   update public.filelab_support_tickets set status='open',updated_at=clock_timestamp() where id=p_ticket;
  end if;
 end if;
 return jsonb_build_object('id',p_ticket,'owner',owner,'fresh',fresh);
end $$;
revoke all on function public.filelab_support_write(uuid,boolean,text,uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.filelab_support_write(uuid,boolean,text,uuid,uuid,text,text,text) to service_role;
commit;
