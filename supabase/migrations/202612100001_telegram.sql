-- Non-destructive upgrade. Apply after 202612090001_filelab.sql.
begin;
create table if not exists public.telegram_accounts (
 user_id uuid primary key references auth.users(id) on delete restrict,
 telegram_id bigint not null unique check (telegram_id>0), display_name text not null default '',
 created_at timestamptz not null default now()
);
create table if not exists public.filelab_plans (
 id text primary key check(id='pro'), stars integer not null check(stars between 1 and 10000),
 enabled boolean not null default false, announcement text not null default '' check(length(announcement)<=300)
);
insert into public.filelab_plans(id,stars) values('pro',149) on conflict do nothing;
create table if not exists public.filelab_orders (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.telegram_accounts(user_id),
 stars integer not null check(stars between 1 and 10000), created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '15 minutes'),
 checkout_id text unique, invoice_url text, terms_version text not null default '2026-12-10', first_charge text unique, canceled boolean not null default false
);
create table if not exists public.filelab_payments (
 charge_id text primary key, order_id uuid not null references public.filelab_orders(id),
 stars integer not null check(stars>0), paid_at timestamptz not null, expires_at timestamptz not null,
 refunded boolean not null default false
);
create index if not exists filelab_payment_order_idx on public.filelab_payments(order_id,expires_at desc);
create table if not exists public.filelab_refunds (charge_id text primary key, order_id uuid not null references public.filelab_orders(id), created_at timestamptz not null default now());
create table if not exists public.filelab_grants (user_id uuid primary key references public.telegram_accounts(user_id), expires_at timestamptz not null);
create table if not exists public.filelab_promos (code_hash text primary key, days integer not null check(days between 1 and 365), expires_at timestamptz not null, created_by uuid not null, redeemed_by uuid references public.telegram_accounts(user_id), redeemed_at timestamptz);
create or replace function public.filelab_redeem(p_user uuid,p_hash text) returns timestamptz language plpgsql security definer set search_path='' as $$
declare r public.filelab_promos; result timestamptz; begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 update public.filelab_promos set redeemed_by=p_user,redeemed_at=now() where code_hash=p_hash and redeemed_by is null and expires_at>now() returning * into r;
 if not found then raise exception 'invalid_promo'; end if;
 result=now()+make_interval(days=>r.days);
 insert into public.filelab_grants(user_id,expires_at) values(p_user,result) on conflict(user_id) do update set expires_at=greatest(public.filelab_grants.expires_at,excluded.expires_at) returning expires_at into result;
 return result;
end $$;
create table if not exists public.filelab_login_replay (hash text primary key, expires_at timestamptz not null);
create table if not exists public.filelab_oidc (state text primary key, challenge text not null, nonce text not null, expires_at timestamptz not null);
create table if not exists public.filelab_rate (bucket text primary key, count integer not null, expires_at timestamptz not null);
create or replace function public.filelab_rate_allow(p_bucket text,p_limit integer) returns boolean language plpgsql security definer set search_path='' as $$
declare n integer; begin
 insert into public.filelab_rate(bucket,count,expires_at) values(p_bucket,1,now()+interval '1 minute') on conflict(bucket) do update set count=case when public.filelab_rate.expires_at<=now() then 1 else public.filelab_rate.count+1 end,expires_at=case when public.filelab_rate.expires_at<=now() then now()+interval '1 minute' else public.filelab_rate.expires_at end returning count into n;
 return n<=p_limit;
end $$;
create table if not exists public.filelab_admin_log (id bigint generated always as identity primary key, actor uuid not null, action text not null, details jsonb not null, created_at timestamptz not null default now());
-- No direct browser access to billing/identity tables.
do $$ declare t text; begin foreach t in array array['telegram_accounts','filelab_plans','filelab_orders','filelab_payments','filelab_refunds','filelab_grants','filelab_promos','filelab_login_replay','filelab_oidc','filelab_rate','filelab_admin_log'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public, anon, authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop; end $$;
create or replace function public.filelab_pro_until(p_user uuid) returns timestamptz
language sql stable security definer set search_path='' as $$
 select greatest((select max(p.expires_at) from public.filelab_payments p join public.filelab_orders o on o.id=p.order_id where o.user_id=p_user and not p.refunded), (select g.expires_at from public.filelab_grants g where g.user_id=p_user));
$$;
create or replace function public.filelab_has_pro() returns boolean language sql stable security definer set search_path='' as $$ select coalesce(public.filelab_pro_until(auth.uid())>now(),false); $$;
-- Existing data remains readable/deletable; only Pro can create/update synchronized records.
drop policy if exists history_owner on public.processing_history;
drop policy if exists presets_owner on public.presets;
create policy history_read on public.processing_history for select to authenticated using(user_id=(select auth.uid()));
create policy history_delete on public.processing_history for delete to authenticated using(user_id=(select auth.uid()));
create policy history_insert on public.processing_history for insert to authenticated with check(user_id=(select auth.uid()) and (select public.filelab_has_pro()));
create policy history_update on public.processing_history for update to authenticated using(user_id=(select auth.uid()) and (select public.filelab_has_pro())) with check(user_id=(select auth.uid()) and (select public.filelab_has_pro()));
create policy presets_read on public.presets for select to authenticated using(user_id=(select auth.uid()));
create policy presets_delete on public.presets for delete to authenticated using(user_id=(select auth.uid()));
create policy presets_insert on public.presets for insert to authenticated with check(user_id=(select auth.uid()) and (select public.filelab_has_pro()));
create policy presets_update on public.presets for update to authenticated using(user_id=(select auth.uid()) and (select public.filelab_has_pro())) with check(user_id=(select auth.uid()) and (select public.filelab_has_pro()));
-- Serialize new invoices per account, even with concurrent clients.
create or replace function public.filelab_new_order(p_user uuid) returns public.filelab_orders language plpgsql security definer set search_path='' as $$
declare r public.filelab_orders; v_plan public.filelab_plans; begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 if coalesce(public.filelab_pro_until(p_user)>now(),false) then raise exception 'already_pro'; end if;
 if exists(select 1 from public.filelab_orders where user_id=p_user and first_charge is not null and not canceled) then raise exception 'subscription_exists'; end if;
 select * into r from public.filelab_orders where user_id=p_user and first_charge is null and not canceled and (expires_at>now() or checkout_id is not null) order by created_at desc limit 1;
 if found then if r.checkout_id is not null then raise exception 'pending_order'; end if; return r; end if;
 select * into v_plan from public.filelab_plans where id='pro' and enabled;
 if not found then raise exception 'sales_disabled'; end if;
 insert into public.filelab_orders(user_id,stars) values(p_user,v_plan.stars) returning * into r; return r;
end $$;
create or replace function public.filelab_checkout(p_order uuid,p_tg bigint,p_stars integer,p_checkout text) returns boolean language plpgsql security definer set search_path='' as $$
declare r public.filelab_orders; begin
 select o.* into r from public.filelab_orders o join public.telegram_accounts a on a.user_id=o.user_id where o.id=p_order and a.telegram_id=p_tg for update of o;
 if not found or r.stars<>p_stars or r.canceled or r.first_charge is not null then return false; end if;
 if r.checkout_id=p_checkout then return true; end if;
 if r.checkout_id is not null or r.expires_at<=now() or coalesce(public.filelab_pro_until(r.user_id)>now(),false) then return false; end if;
 update public.filelab_orders set checkout_id=p_checkout where id=p_order; return true;
end $$;
-- Payment and entitlement update in one DB transaction. Same charge cannot extend twice.
create or replace function public.filelab_record_payment(p_order uuid,p_tg bigint,p_stars integer,p_charge text,p_paid timestamptz,p_expires timestamptz,p_first boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare r public.filelab_orders; existing public.filelab_payments; begin
 select o.* into r from public.filelab_orders o join public.telegram_accounts a on a.user_id=o.user_id where o.id=p_order and a.telegram_id=p_tg for update of o;
 if not found or r.stars<>p_stars or p_expires<=p_paid or p_expires>p_paid+interval '32 days' then raise exception 'invalid_payment'; end if;
 select * into existing from public.filelab_payments where charge_id=p_charge;
 if found then if existing.order_id<>p_order or existing.stars<>p_stars then raise exception 'charge_conflict'; end if; return false; end if;
 if r.checkout_id is null then raise exception 'checkout_missing'; end if;
 if p_first then
  if r.first_charge is not null and r.first_charge<>p_charge then raise exception 'first_charge_conflict'; end if;
  if r.checkout_id is null then raise exception 'checkout_missing'; end if;
  update public.filelab_orders set first_charge=p_charge where id=p_order;
 end if;
 -- Renewal can arrive before initial notification; entitlement is based on signed expiry.
 insert into public.filelab_payments(charge_id,order_id,stars,paid_at,expires_at,refunded) values(p_charge,p_order,p_stars,p_paid,p_expires,exists(select 1 from public.filelab_refunds where charge_id=p_charge and order_id=p_order));
 return true;
end $$;
create or replace function public.filelab_record_refund(p_order uuid,p_tg bigint,p_stars integer,p_charge text) returns void language plpgsql security definer set search_path='' as $$
declare r public.filelab_orders; begin
 select o.* into r from public.filelab_orders o join public.telegram_accounts a on a.user_id=o.user_id where o.id=p_order and a.telegram_id=p_tg for update of o;
 if not found or r.stars<>p_stars then raise exception 'invalid_refund'; end if;
 if exists(select 1 from public.filelab_payments where charge_id=p_charge and order_id<>p_order) then raise exception 'refund_conflict'; end if;
 insert into public.filelab_refunds(charge_id,order_id) values(p_charge,p_order) on conflict do nothing;
 update public.filelab_payments set refunded=true where charge_id=p_charge and order_id=p_order;
end $$;
create or replace function public.filelab_admin_summary() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('users',(select count(*) from public.telegram_accounts),'pro',(select count(*) from public.telegram_accounts a where public.filelab_pro_until(a.user_id)>now()),'stars30',(select coalesce(sum(stars),0) from public.filelab_payments where not refunded and paid_at>now()-interval '30 days'),'tools',(select coalesce(jsonb_object_agg(tool,n),'{}'::jsonb) from (select tool,count(*) n from public.processing_history group by tool) x));
$$;
-- Only service role can call privileged RPCs, no default PUBLIC execute.
do $$ declare f regprocedure; begin for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('filelab_pro_until','filelab_has_pro','filelab_new_order','filelab_checkout','filelab_record_payment','filelab_record_refund','filelab_admin_summary','filelab_rate_allow','filelab_redeem') loop execute format('revoke all on function %s from public, anon, authenticated',f); execute format('grant execute on function %s to service_role',f); end loop; end $$;
grant execute on function public.filelab_has_pro() to authenticated;
commit;
