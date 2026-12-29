import { createPublicKey } from 'node:crypto';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({mode})=>{
  const env=loadEnv(mode,process.cwd(),'VITE_FILELAB_OFFLINE_PRO_');
  if(env.VITE_FILELAB_OFFLINE_PRO_PRIVATE_KEY)throw new Error('Keep the Offline Pro private key in the server environment only.');
  const publicKey=env.VITE_FILELAB_OFFLINE_PRO_PUBLIC_KEY;
  if(publicKey){
    try{
      if(!/^[A-Za-z0-9_-]+$/.test(publicKey))throw new Error();
      const bytes=Buffer.from(publicKey,'base64url');
      const key=createPublicKey({key:bytes,format:'der',type:'spki'});
      if(key.asymmetricKeyType!=='ec'||key.asymmetricKeyDetails?.namedCurve!=='prime256v1'||
        !key.export({format:'der',type:'spki'}).equals(bytes))throw new Error();
    }catch{
      throw new Error('VITE_FILELAB_OFFLINE_PRO_PUBLIC_KEY must contain the P-256 SPKI public key.');
    }
  }
  return {plugins:[vue(),{name:'filelab-preview-csp',configurePreviewServer(server){server.middlewares.use((req,res,next)=>{const worker=(req.url??'').startsWith('/schema-engine/')||(req.url??'').startsWith('/font-engine/');res.setHeader('Content-Security-Policy',worker?"default-src 'none'; script-src 'self' 'unsafe-eval'; connect-src 'none'; worker-src 'none'; object-src 'none'":"default-src 'self'; script-src 'self' blob: https://telegram.org 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' blob: https://*.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self' https://web.telegram.org https://*.telegram.org");next();});}}],build:{target:'es2022'},worker:{format:'es',rollupOptions:{output:{entryFileNames:chunk=>chunk.name.startsWith('schema.worker')?'schema-engine/[name]-[hash].js':chunk.name.startsWith('font.worker')?'font-engine/[name]-[hash].js':'assets/[name]-[hash].js'}}},optimizeDeps:{exclude:['@ffmpeg/ffmpeg']}};
});
