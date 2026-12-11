const encoder=new TextEncoder();
export const hex=(b:ArrayBuffer|Uint8Array)=>Array.from(new Uint8Array(b instanceof Uint8Array?b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength):b),x=>x.toString(16).padStart(2,'0')).join('');
export const base64url=(b:Uint8Array)=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export const randomToken=()=>base64url(crypto.getRandomValues(new Uint8Array(32)));
export async function sha256(s:string){return new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s)));}
export async function hmac(key:string|Uint8Array,data:string){const k=await crypto.subtle.importKey('raw',typeof key==='string'?encoder.encode(key):new Uint8Array(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',k,encoder.encode(data)));}
export function equal(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
export function telegramId(v:unknown):number{if(typeof v==='string'&&/^\d{1,16}$/.test(v))v=Number(v);if(typeof v!=='number'||!Number.isSafeInteger(v)||v<=0)throw new Error('invalid_identity');return v;}
export async function verifyInitData(raw:string,token:string,now=Math.floor(Date.now()/1000)){
 if(typeof raw!=='string'||raw.length>16384)throw new Error('invalid_init');const p=new URLSearchParams(raw);const keys=[...p.keys()];if(new Set(keys).size!==keys.length)throw new Error('duplicate_field');
 const hash=p.get('hash')||'';if(!/^[a-f0-9]{64}$/.test(hash))throw new Error('invalid_hash');p.delete('hash');
 const data=[...p.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>`${k}=${v}`).join('\n');
 const secret=await hmac('WebAppData',token);if(!equal(hex(await hmac(secret,data)),hash))throw new Error('invalid_signature');
 const stamp=Number(p.get('auth_date'));if(!Number.isInteger(stamp)||stamp<now-300||stamp>now+30)throw new Error('expired_init');
 const user=JSON.parse(p.get('user')||'null');return {id:telegramId(user?.id),name:[user.first_name,user.last_name].filter(x=>typeof x==='string').join(' ').slice(0,120),hash};
}
export const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function paymentFields(p:any){if(p?.currency!=='XTR'||!uuid(p.invoice_payload)||!Number.isInteger(p.total_amount)||p.total_amount<1||p.total_amount>10000||typeof p.telegram_payment_charge_id!=='string'||!p.telegram_payment_charge_id||p.telegram_payment_charge_id.length>256)throw new Error('invalid_payment');return {p_order:p.invoice_payload,p_stars:p.total_amount,p_charge:p.telegram_payment_charge_id};}
