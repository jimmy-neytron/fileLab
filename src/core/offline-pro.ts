import { isPro } from './entitlements';
import type { Account } from './telegram';
import { readLocal, writeLocal } from './utils';
import { verifyOfflineLicense, type OfflinePro } from './offline-license';

const publicKey = import.meta.env.VITE_FILELAB_OFFLINE_PRO_PUBLIC_KEY;

export function readOfflinePro(): Promise<OfflinePro | null> {
  return verifyOfflineLicense(readLocal<unknown>('offline-pro', null),publicKey);
}

/** Verify the signature, subject and subscription date before accepting a server response. */
export async function verifyAccountLicense(userId: string, account: Account): Promise<OfflinePro | null> {
  if (!userId || !isPro(account) || !account.until) return null;
  const claims = await verifyOfflineLicense(account.offlineLicense,publicKey);
  if (!claims || claims.userId !== userId || Math.floor(Date.parse(account.until)/1000) !== Date.parse(claims.until)/1000) return null;
  return claims;
}

export function storeOfflineLicense(license: string | null) {
  writeLocal('offline-pro',license);
}

export function clearOfflinePro() {
  storeOfflineLicense(null);
}
