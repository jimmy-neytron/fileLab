-- Test project only. All changes rolled back. No Bot API calls.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); t uuid:=gen_random_uuid(); order_id uuid:=gen_random_uuid(); charge text:=gen_random_uuid()::text; tg bigint:=900719901001; rows jsonb;
begin
 if has_table_privilege('authenticated','public.filelab_refund_requests','INSERT') or has_function_privilege('authenticated','public.filelab_claim_refund(uuid,text,text,uuid)','EXECUTE') or has_function_privilege('anon','public.filelab_admin_payments(text,text,timestamptz,timestamptz,uuid,integer)','EXECUTE') then raise exception 'privileges leaked'; end if;
 insert into auth.users(id,aud,role,email,created_at,updated_at,raw_app_meta_data,raw_user_meta_data) values (a,'authenticated','authenticated',a::text||'@test.invalid',now(),now(),'{}','{}'),(b,'authenticated','authenticated',b::text||'@test.invalid',now(),now(),'{}','{}');
 insert into public.telegram_accounts(user_id,telegram_id,display_name) values(a,tg,'Test payer'),(b,tg+1,'Other payer');
 insert into public.filelab_orders(id,user_id,stars,checkout_id,first_charge) values(order_id,a,149,charge,charge);
 insert into public.filelab_payments(charge_id,order_id,stars,paid_at,expires_at) values(charge,order_id,149,now(),now()+interval '30 days');
 insert into public.filelab_support_tickets(id,user_id,category,subject) values(t,b,'payment','Wrong owner');
 rows:=public.filelab_admin_payments(tg::text,'paid',null,null,null,0);
 if jsonb_array_length(rows)<>1 or rows->0->>'charge_id'<>charge then raise exception 'payer search failed'; end if;
 if jsonb_array_length(public.filelab_admin_payments(charge,'all',null,null,t,0))<>0 then raise exception 'ticket ownership filter failed'; end if;
 begin perform public.filelab_claim_refund(a,charge,'wrong ticket',t);raise exception 'wrong ticket accepted';exception when others then if sqlerrm<>'invalid_request' then raise;end if;end;
 if not public.filelab_claim_refund(a,charge,'valid reason',null) then raise exception 'claim failed';end if;
 if public.filelab_claim_refund(b,charge,'duplicate claim',null) then raise exception 'duplicate claim accepted';end if;
 if jsonb_array_length(public.filelab_admin_payments(charge,'review',null,null,null,0))<>1 then raise exception 'review status missing';end if;
 perform public.filelab_finish_refund(a,charge,tg,149,order_id);
 perform public.filelab_finish_refund(a,charge,tg,149,order_id);
 if public.filelab_pro_until(a) is not null then raise exception 'refunded access remained';end if;
 if (select count(*) from public.filelab_admin_log where action='refund-confirmed' and details->>'chargeId'=charge)<>1 then raise exception 'duplicate confirmation audit';end if;
 if jsonb_array_length(public.filelab_admin_payments(charge,'refunded',null,null,null,0))<>1 then raise exception 'refund not visible';end if;
 raise notice 'Admin payments smoke checks passed; rolling back';
end $$;
rollback;
