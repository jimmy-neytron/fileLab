-- Run ONLY in a test project after applying both migrations. All writes roll back.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); x public.filelab_orders; now_at timestamptz:=now(); tg_a bigint:=900719900001; tg_b bigint:=900719900002; charge text:=gen_random_uuid()::text;
begin
 if has_table_privilege('authenticated','public.filelab_payments','INSERT') or has_function_privilege('authenticated','public.filelab_record_payment(uuid,bigint,integer,text,timestamptz,timestamptz,boolean)','EXECUTE') then raise exception 'billing write privileges leaked'; end if;
 insert into auth.users(id,aud,role,email,created_at,updated_at,raw_app_meta_data,raw_user_meta_data) values (a,'authenticated','authenticated',a::text||'@test.invalid',now(),now(),'{}','{}'),(b,'authenticated','authenticated',b::text||'@test.invalid',now(),now(),'{}','{}');
 insert into public.telegram_accounts(user_id,telegram_id) values(a,tg_a),(b,tg_b);
 update public.filelab_plans set enabled=true,stars=149 where id='pro';
 x:=public.filelab_new_order(a);
 if x.stars<>149 then raise exception 'price not authoritative'; end if;
 if (public.filelab_new_order(a)).id<>x.id then raise exception 'duplicate order'; end if;
 if public.filelab_checkout(x.id,tg_b,149,'wrong-user') or public.filelab_checkout(x.id,tg_a,148,'wrong-price') then raise exception 'checkout accepted wrong identity/price'; end if;
 if not public.filelab_checkout(x.id,tg_a,149,'checkout-'||charge) then raise exception 'checkout rejected'; end if;
 if public.filelab_checkout(x.id,tg_a,149,'second-checkout-'||charge) then raise exception 'duplicate checkout'; end if;
 if public.filelab_pro_until(a) is not null then raise exception 'Pro before payment'; end if;
 if not public.filelab_record_payment(x.id,tg_a,149,charge,now_at,now_at+interval '30 days',true) then raise exception 'first payment missing'; end if;
 if public.filelab_record_payment(x.id,tg_a,149,charge,now_at,now_at+interval '30 days',true) then raise exception 'duplicate charge applied'; end if;
 if public.filelab_pro_until(a)<>now_at+interval '30 days' or public.filelab_pro_until(b) is not null then raise exception 'entitlement failure'; end if;
 perform public.filelab_record_refund(x.id,tg_a,149,charge);
 if public.filelab_pro_until(a) is not null then raise exception 'refunded entitlement remained'; end if;
 perform public.filelab_record_payment(x.id,tg_a,149,charge,now_at,now_at+interval '30 days',true);
 if public.filelab_pro_until(a) is not null then raise exception 'refund replay lost'; end if;
 perform public.filelab_record_refund(x.id,tg_a,149,charge||'-renewal');
 perform public.filelab_record_payment(x.id,tg_a,149,charge||'-renewal',now_at,now_at+interval '30 days',false);
 if public.filelab_pro_until(a) is not null then raise exception 'out-of-order refund lost'; end if;
 insert into public.filelab_promos(code_hash,days,expires_at,created_by) values(charge,10,now()+interval '1 day',a);
 perform public.filelab_redeem(b,charge);
 if public.filelab_pro_until(b)<=now() then raise exception 'gift not active'; end if;
 begin perform public.filelab_redeem(a,charge); raise exception 'promo accepted twice'; exception when others then if sqlerrm<>'invalid_promo' then raise; end if; end;
 perform set_config('request.jwt.claim.sub',a::text,true);
 if public.filelab_has_pro() then raise exception 'wrong-user entitlement'; end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if not public.filelab_has_pro() then raise exception 'missing user entitlement'; end if;
 raise notice 'Billing smoke checks passed; rolling back';
end $$;
rollback;
