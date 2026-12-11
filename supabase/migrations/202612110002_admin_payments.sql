-- Apply after Telegram and support migrations. No existing data is deleted.
begin;
create table if not exists public.filelab_refund_requests (
 charge_id text primary key references public.filelab_payments(charge_id),
 actor uuid not null, reason text not null check(char_length(reason) between 3 and 500),
 ticket_id uuid references public.filelab_support_tickets(id) on delete set null,
 state text not null default 'processing' check(state in ('processing','review','confirmed')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.filelab_refund_requests enable row level security;
revoke all on public.filelab_refund_requests from public, anon, authenticated;
grant all on public.filelab_refund_requests to service_role;
create index if not exists filelab_payments_paid_idx on public.filelab_payments(paid_at desc,charge_id);
create index if not exists filelab_orders_user_idx on public.filelab_orders(user_id);
create or replace function public.filelab_admin_payments(p_query text,p_status text,p_from timestamptz,p_to timestamptz,p_ticket uuid,p_page integer)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(q) order by q.paid_at desc,q.charge_id desc),'[]'::jsonb) from (
 select p.charge_id,p.stars,p.paid_at,p.expires_at,p.refunded,p.order_id,o.canceled,o.user_id,a.telegram_id::text as telegram_id,a.display_name,
 public.filelab_pro_until(o.user_id) as pro_until,r.reason,r.ticket_id,r.created_at as requested_at,r.actor as requested_by,
 case when p.refunded then 'refunded' when r.state is not null then 'review' else 'paid' end as status
 from public.filelab_payments p join public.filelab_orders o on o.id=p.order_id join public.telegram_accounts a on a.user_id=o.user_id
 left join public.filelab_refund_requests r on r.charge_id=p.charge_id
 where (p_query='' or a.telegram_id::text=p_query or p.charge_id=p_query or strpos(lower(a.display_name),lower(p_query))>0)
 and (p_status='all' or p_status=case when p.refunded then 'refunded' when r.state is not null then 'review' else 'paid' end)
 and (p_from is null or p.paid_at>=p_from) and (p_to is null or p.paid_at<p_to)
 and (p_ticket is null or exists(select 1 from public.filelab_support_tickets t where t.id=p_ticket and t.user_id=o.user_id))
 order by p.paid_at desc,p.charge_id desc limit 31 offset (greatest(0,least(p_page,10000))*30)
 ) q;
$$;
-- A permanent claim prevents duplicate external refund calls, even if the request times out.
create or replace function public.filelab_claim_refund(p_actor uuid,p_charge text,p_reason text,p_ticket uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare p public.filelab_payments; owner_id uuid; begin
 select * into p from public.filelab_payments where charge_id=p_charge for update;
 if not found or p.refunded then return false; end if;
 select user_id into owner_id from public.filelab_orders where id=p.order_id;
 if p_ticket is not null and not exists(select 1 from public.filelab_support_tickets where id=p_ticket and user_id=owner_id) then raise exception 'invalid_request'; end if;
 insert into public.filelab_refund_requests(charge_id,actor,reason,ticket_id) values(p_charge,p_actor,p_reason,p_ticket) on conflict do nothing;
 if not found then return false; end if;
 insert into public.filelab_admin_log(actor,action,details) values(p_actor,'refund-requested',jsonb_build_object('chargeId',p_charge,'reason',p_reason,'ticketId',p_ticket));
 return true;
end $$;
-- Commit the refund and audit atomically after verified Telegram success.
create or replace function public.filelab_finish_refund(p_actor uuid,p_charge text,p_tg bigint,p_stars integer,p_order uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform public.filelab_record_refund(p_order,p_tg,p_stars,p_charge);
 update public.filelab_refund_requests set state='confirmed',updated_at=now() where charge_id=p_charge and state<>'confirmed';
 if found then insert into public.filelab_admin_log(actor,action,details) values(p_actor,'refund-confirmed',jsonb_build_object('chargeId',p_charge,'stars',p_stars)); end if;
end $$;
-- Reconciliation from signed webhook also finalizes an existing claim.
create or replace function public.filelab_refund_claim_sync() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.refunded and not old.refunded then
  update public.filelab_refund_requests set state='confirmed',updated_at=now() where charge_id=new.charge_id and state<>'confirmed';
  insert into public.filelab_admin_log(actor,action,details) select actor,'refund-confirmed',jsonb_build_object('chargeId',new.charge_id,'stars',new.stars) from public.filelab_refund_requests where charge_id=new.charge_id;
 end if;
 return new;
end $$;
drop trigger if exists filelab_refund_claim_sync on public.filelab_payments;
create trigger filelab_refund_claim_sync after update of refunded on public.filelab_payments for each row execute function public.filelab_refund_claim_sync();
revoke all on function public.filelab_admin_payments(text,text,timestamptz,timestamptz,uuid,integer),public.filelab_claim_refund(uuid,text,text,uuid),public.filelab_finish_refund(uuid,text,bigint,integer,uuid),public.filelab_refund_claim_sync() from public,anon,authenticated;
grant execute on function public.filelab_admin_payments(text,text,timestamptz,timestamptz,uuid,integer),public.filelab_claim_refund(uuid,text,text,uuid),public.filelab_finish_refund(uuid,text,bigint,integer,uuid),public.filelab_refund_claim_sync() to service_role;
commit;
