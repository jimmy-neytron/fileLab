/** Issue a JWS for the server-confirmed Pro period. The signing key stays on the server. */
export async function signOfflineLicense(userId: string, until: string | null, privateKey: string | undefined, now = Date.now()): Promise<string | null> {
  const expires = until ? Math.floor(Date.parse(until) / 1000) : NaN;
  const issued = Math.floor(now / 1000);
  if (!privateKey || !Number.isSafeInteger(expires) || expires <= issued) return null;

  const keyBytes = Uint8Array.from(atob(privateKey.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', keyBytes, {name:'ECDSA',namedCurve:'P-256'}, false, ['sign']);
  const encode = (value: Uint8Array) => btoa(String.fromCharCode(...value)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const encoder = new TextEncoder();
  const header = encode(encoder.encode(JSON.stringify({alg:'ES256',typ:'JWT'})));
  const payload = encode(encoder.encode(JSON.stringify({iss:'filelab-billing',aud:'filelab-offline-pro',sub:userId,iat:issued,exp:expires})));
  const input = `${header}.${payload}`;
  const signature = await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'}, key, encoder.encode(input));
  return `${input}.${encode(new Uint8Array(signature))}`;
}

export async function issueOfflineLicense(userId: string, until: string | null, privateKey: string | undefined): Promise<string | null> {
  try {
    return await signOfflineLicense(userId, until, privateKey);
  } catch {
    console.error('FileLab offline Pro signing key is invalid');
    return null;
  }
}
