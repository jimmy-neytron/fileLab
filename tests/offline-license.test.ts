import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { signOfflineLicense } from '../supabase/functions/_shared/offline-license.ts';
import { verifyOfflineLicense } from '../src/core/offline-license.ts';

function keys() {
  const pair = generateKeyPairSync('ec',{namedCurve:'prime256v1'});
  return {
    privateKey: pair.privateKey.export({type:'pkcs8',format:'der'}).toString('base64url'),
    publicKey: pair.publicKey.export({type:'spki',format:'der'}).toString('base64url')
  };
}
const trusted=keys(), other=keys();
const userId='e7a95ac8-de8b-4b29-98b5-2ab2f623cb60';
const now=1797500000000;
const until=new Date(now+86400000).toISOString();
const license=(key=trusted.privateKey) => signOfflineLicense(userId,until,key,now);

function tamper(token:string, part:0|1, values:Record<string,unknown>) {
  const parts=token.split('.');
  const decoded=JSON.parse(Buffer.from(parts[part],'base64url').toString('utf8'));
  parts[part]=Buffer.from(JSON.stringify({...decoded,...values})).toString('base64url');
  return parts.join('.');
}

test('server signs an exact account and subscription expiration using the trusted key',async()=>{
  const token=await license();
  assert.ok(token);
  assert.deepEqual(await verifyOfflineLicense(token,trusted.publicKey,now),{userId,until});
  assert.equal(await verifyOfflineLicense(token,other.publicKey,now),null);
  assert.equal(await verifyOfflineLicense(token,undefined,now),null);
});

test('reject forged expiration, account, algorithm, signature, unsigned storage and foreign key',async()=>{
  const token=(await license())!;
  for(const modified of [
    tamper(token,1,{exp:Math.floor(now/1000)+31536000}),
    tamper(token,1,{sub:'ffffffff-ffff-ffff-ffff-ffffffffffff'}),
    tamper(token,0,{alg:'none'}),
    tamper(token,0,{alg:'HS256'}),
    token.split('.').slice(0,2).join('.')+'.',
    token.slice(0,token.lastIndexOf('.')+1)+Buffer.alloc(64).toString('base64url'),
    await license(other.privateKey),
    {userId,until,pro:true}
  ]) assert.equal(await verifyOfflineLicense(modified,trusted.publicKey,now),null);
});

test('valid signatures expire at the signed deadline and future-issued licenses are rejected',async()=>{
  const token=(await license())!;
  assert.ok(await verifyOfflineLicense(token,trusted.publicKey,Date.parse(until)-1));
  assert.equal(await verifyOfflineLicense(token,trusted.publicKey,Date.parse(until)),null);
  assert.equal(await verifyOfflineLicense(token,trusted.publicKey,now-120000),null);
  assert.equal(await signOfflineLicense(userId,until,undefined,now),null);
  assert.equal(await signOfflineLicense(userId,null,trusted.privateKey,now),null);
  assert.equal(await signOfflineLicense(userId,until,trusted.privateKey,Date.parse(until)),null);
});
