import { createPrivateKey, createPublicKey, generateKeyPairSync } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const privateFile = '.env.offline-pro.server.local';
const clientFile = '.env.local';
const privateName = 'FILELAB_OFFLINE_PRO_PRIVATE_KEY';
const publicName = 'VITE_FILELAB_OFFLINE_PRO_PUBLIC_KEY';

async function readOptional(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw error;
  }
}

const privateEnv = await readOptional(privateFile);
const clientEnv = await readOptional(clientFile);
const rootEnv = await readOptional('.env');
const option = (text, name) => text.match(new RegExp(`^${name}=([^\\r\\n]*)`, 'm'))?.[1].trim().replace(/^["']|["']$/g, '');
const storedPrivate = option(privateEnv, privateName);
const configuredPublic = [process.env[publicName], option(clientEnv,publicName), option(rootEnv,publicName)].filter(Boolean);

let privateKey;
if (storedPrivate) {
  privateKey = createPrivateKey({type:'pkcs8',format:'der',key:Buffer.from(storedPrivate,'base64url')});
} else {
  if (privateEnv || configuredPublic.length) throw new Error('Offline Pro keys are already configured. Restore the existing private key before generating a replacement.');
  privateKey = generateKeyPairSync('ec',{namedCurve:'prime256v1'}).privateKey;
}
const publicKey = createPublicKey(privateKey).export({type:'spki',format:'der'}).toString('base64url');
if (configuredPublic.some(value => value !== publicKey)) throw new Error('Public key differs from the existing signing key. No files were changed.');

if (!storedPrivate) {
  const encoded = privateKey.export({type:'pkcs8',format:'der'}).toString('base64url');
  /** Private key is written to a gitignored server-only file. */
  await writeFile(privateFile,`${privateName}=${encoded}\n`,{flag:'wx',mode:0o600});
}
if (!option(clientEnv,publicName)) {
  const line = `${publicName}=${publicKey}`;
  const updated = new RegExp(`^${publicName}=`, 'm').test(clientEnv)
    ? clientEnv.replace(new RegExp(`^${publicName}=[^\\r\\n]*`,'m'),line)
    : `${clientEnv}${clientEnv && !clientEnv.endsWith('\n')?'\n':''}${line}\n`;
  await writeFile(clientFile,updated);
}
console.log(`Offline Pro keys are ready: ${privateFile} (server), ${clientFile} (public key). Existing keys are preserved.`);
