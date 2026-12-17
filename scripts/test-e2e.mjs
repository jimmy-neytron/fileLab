import { generateKeyPairSync } from 'node:crypto';
import { spawnSync } from 'node:child_process';

// A throwaway key and separate output prevent test licenses from working in a production build.
const {privateKey,publicKey} = generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const buildDir = 'dist-e2e';
const publicEnv = {...process.env,VITE_FILELAB_OFFLINE_PRO_PUBLIC_KEY:publicKey.export({type:'spki',format:'der'}).toString('base64url')};
const testEnv = {...publicEnv,FILELAB_TEST_BUILD_DIR:buildDir,FILELAB_TEST_OFFLINE_PRO_PRIVATE_KEY:privateKey.export({type:'pkcs8',format:'der'}).toString('base64url')};

function run(args,env) {
  const result = spawnSync(process.execPath,args,{stdio:'inherit',env});
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(['scripts/prepare-assets.mjs'],publicEnv);
run(['node_modules/vite/bin/vite.js','build','--outDir',buildDir],publicEnv);
run(['scripts/prepare-pwa.mjs',buildDir],publicEnv);
run(['node_modules/@playwright/test/cli.js','test',...process.argv.slice(2)],testEnv);
