-- Only in a test project after migrations; all changes roll back.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); staff uuid:=gen_random_uuid(); ticket uuid:=gen_random_uuid(); initial uuid:=gen_random_uuid(); reply_id uuid:=gen_random_uuid(); result jsonb;
begin
 if has_table_privilege('authenticated','public.filelab_support_tickets','SELECT') or has_table_privilege('anon','public.filelab_support_messages','SELECT') or has_table_privilege('authenticated','public.filelab_support_messages','INSERT') or has_function_privilege('authenticated','public.filelab_support_write(uuid,boolean,text,uuid,uuid,text,text,text)','EXECUTE') or has_function_privilege('anon','public.filelab_support_write(uuid,boolean,text,uuid,uuid,text,text,text)','EXECUTE') then raise exception 'support privileges leaked'; end if;
 insert into auth.users(id,aud,role,email,created_at,updated_at,raw_app_meta_data,raw_user_meta_data) select id,'authenticated','authenticated',id::text||'@test.invalid',now(),now(),'{}','{}' from unnest(array[a,b,staff]) as u(id);
 result:=public.filelab_support_write(a,false,'create',ticket,initial,'payment','Payment issue','First message');
 if (result->>'fresh')::boolean is not true then raise exception 'create failed'; end if;
 result:=public.filelab_support_write(a,false,'create',ticket,initial,'payment','Payment issue','First message');
 if (result->>'fresh')::boolean is not false then raise exception 'create replay failed'; end if;
 begin perform public.filelab_support_write(b,false,'reply',ticket,gen_random_uuid(),null,null,'intrusion'); raise exception 'foreign reply allowed'; exception when others then if sqlerrm<>'ticket_not_found' then raise; end if; end;
 begin perform public.filelab_support_write(b,false,'resolve',ticket,null); raise exception 'foreign resolve allowed'; exception when others then if sqlerrm<>'ticket_not_found' then raise; end if; end;
 perform public.filelab_support_write(staff,true,'reply',ticket,reply_id,null,null,'Support response');
 if (select status from public.filelab_support_tickets where id=ticket)<>'waiting_user' then raise exception 'staff state incorrect'; end if;
 result:=public.filelab_support_write(staff,true,'reply',ticket,reply_id,null,null,'Support response');
 if (result->>'fresh')::boolean or (select count(*) from public.filelab_support_messages where ticket_id=ticket)<>2 then raise exception 'reply replay duplicated'; end if;
 perform public.filelab_support_write(a,false,'reply',ticket,gen_random_uuid(),null,null,'Thank you');
 if (select status from public.filelab_support_tickets where id=ticket)<>'open' then raise exception 'user state incorrect'; end if;
 perform public.filelab_support_write(a,false,'resolve',ticket,null);
 begin perform public.filelab_support_write(a,false,'reply',ticket,gen_random_uuid(),null,null,'Closed'); raise exception 'closed reply allowed'; exception when others then if sqlerrm<>'ticket_resolved' then raise; end if; end;
 perform public.filelab_support_write(a,false,'reopen',ticket,null);
 if (select status from public.filelab_support_tickets where id=ticket)<>'open' then raise exception 'reopen failed'; end if;
 raise notice 'Support smoke checks passed; rolling back';
end $$;
rollback;
