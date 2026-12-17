export interface OfflinePro {
  userId: string;
  until: string;
}

// The only accepted JWS header is {"alg":"ES256","typ":"JWT"}.
const header = 'eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const base64url = /^[A-Za-z0-9_-]+$/;

function decode(value: string): Uint8Array<ArrayBuffer> {
  if (!base64url.test(value)) throw new Error('Invalid base64url');
  return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')), char => char.charCodeAt(0));
}

/** The caller supplies only the build-trusted public key, never a key from storage or the token. */
export async function verifyOfflineLicense(token: unknown, publicKey: string | undefined, now = Date.now()): Promise<OfflinePro | null> {
  if (typeof token !== 'string' || token.length > 2048 || !publicKey) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== header) return null;
    const signature = decode(parts[2]);
    if (signature.length !== 64) return null;
    const key = await crypto.subtle.importKey('spki',decode(publicKey),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    const verified = await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!verified) return null;

    const claims = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode(parts[1]))) as Record<string,unknown>;
    const {iss,aud,sub,iat,exp} = claims;
    const seconds = Math.floor(now / 1000);
    if (iss !== 'filelab-billing' || aud !== 'filelab-offline-pro' || typeof sub !== 'string' || !uuid.test(sub) ||
      typeof iat !== 'number' || !Number.isSafeInteger(iat) || iat < 0 || iat > seconds + 60 ||
      typeof exp !== 'number' || !Number.isSafeInteger(exp) || exp <= seconds || exp <= iat) return null;
    return {userId:sub,until:new Date(exp*1000).toISOString()};
  } catch {
    return null;
  }
}
