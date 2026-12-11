import type { SupabaseClient, Session } from '@supabase/supabase-js';
import type {HistoryEntry,Preset} from './types';
export interface CloudStats { total_files:number; input_bytes:number; output_bytes:number; }
const url=import.meta.env.VITE_SUPABASE_URL;const key=import.meta.env.VITE_SUPABASE_ANON_KEY;
export const cloudConfigured=Boolean(url&&key);
let clientPromise:Promise<SupabaseClient>|undefined;
export function cloud(){if(!cloudConfigured)throw new Error('Синхронизация недоступна.');return clientPromise??=(import('@supabase/supabase-js').then(({createClient})=>createClient(url,key,{auth:{detectSessionInUrl:false}})));}
export async function getSession(){const c=await cloud();const {data,error}=await c.auth.getSession();if(error)throw error;return data.session;}
export async function sendLink(email:string){const c=await cloud();const {error}=await c.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin,shouldCreateUser:false}});if(error)throw error;}
export async function signOut(){const c=await cloud();const {error}=await c.auth.signOut();if(error)throw error;}
export async function pull(session:Session){const c=await cloud();const user_id=session.user.id;const [h,p,s]=await Promise.all([c.from('processing_history').select('id,tool,name,input_bytes,output_bytes,created_at').eq('user_id',user_id).order('created_at',{ascending:false}).limit(500),c.from('presets').select('id,tool,name,options,created_at').eq('user_id',user_id).order('created_at',{ascending:false}),c.rpc('filelab_stats')]);if(h.error)throw h.error;if(p.error)throw p.error;if(s.error)throw s.error;return {history:h.data as HistoryEntry[],presets:p.data as Preset[],stats:s.data?.[0] as CloudStats|undefined};}
export async function saveHistory(session:Session,entry:HistoryEntry){const c=await cloud();const {error}=await c.from('processing_history').upsert({...entry,name:'Файл '+entry.tool,user_id:session.user.id});if(error)throw error;}
export async function savePreset(session:Session,preset:Preset){const c=await cloud();const {error}=await c.from('presets').upsert({...preset,user_id:session.user.id});if(error)throw error;}
export async function removePreset(session:Session,id:string){const c=await cloud();const {error}=await c.from('presets').delete().eq('id',id).eq('user_id',session.user.id);if(error)throw error;}
export async function clearHistory(session:Session){const c=await cloud();const {error}=await c.from('processing_history').delete().eq('user_id',session.user.id);if(error)throw error;}
