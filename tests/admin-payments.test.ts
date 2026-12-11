import {test} from 'node:test';
import assert from 'node:assert/strict';
import {paymentFilter,refundInput,accountInput,matchesRefund} from '../supabase/functions/_shared/admin-validation.ts';
const ticket='9a4320c1-1a22-4b33-8c44-123456789012';
test('payment filters are bounded and preserve exact search values',()=>{
 assert.deepEqual(paymentFilter({query:' 12345 ',status:'refunded',page:1,ticketId:ticket}),{p_query:'12345',p_status:'refunded',p_from:null,p_to:null,p_ticket:ticket,p_page:1});
 for(const v of [{page:-1},{page:1.5},{page:10001},{status:'x'},{query:'a'.repeat(257)},{ticketId:'x'},{from:'2026-12-11'},{from:'2026-12-12T00:00:00.000Z',to:'2026-12-11T00:00:00.000Z'}])assert.throws(()=>paymentFilter(v),/invalid_request/);
});
test('refund requires a real charge, bounded reason and optional valid ticket',()=>{
 assert.deepEqual(refundInput({chargeId:'charge',reason:'  Duplicate payment  ',ticketId:ticket}),{charge:'charge',reason:'Duplicate payment',ticket});
 for(const v of [{chargeId:''},{reason:'  '},{reason:'ab'},{reason:'x'.repeat(501)},{ticketId:'x'}])assert.throws(()=>refundInput({chargeId:'charge',reason:'valid reason',...v}),/invalid_request/);
});
test('Telegram account lookup rejects nondecimal or unsafe identities',()=>{
 assert.equal(accountInput({telegramId:'123456789'}),123456789);
 for(const id of ['@user','1e5','0',-1,9007199254740992])assert.throws(()=>accountInput({telegramId:id}));
});
test('reconciliation only accepts exact outgoing refund to the original payer',()=>{
 const t={id:'charge',amount:149,receiver:{type:'user',user:{id:123}}};assert.equal(matchesRefund(t,'charge',123,149),true);
 for(const v of [{id:'other'},{amount:148},{nanostar_amount:1},{receiver:{type:'user',user:{id:124}}},{receiver:{type:'other',user:{id:123}}},{receiver:undefined,source:{type:'user',user:{id:123}}},{source:{type:'user'}}])assert.equal(matchesRefund({...t,...v},'charge',123,149),false);
});
