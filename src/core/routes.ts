import type {Page} from './types.ts';
const pages = ['home','history','presets','settings','pro','admin','support','admin-support','terms','privacy','images','video','fonts','audio','pdf','archives','svg','data','textlab','devlab'] as const;
export const isPage = (value:unknown): value is Page => typeof value==='string' && (pages as readonly string[]).includes(value);
export function pagePath(page:Page):string {return page==='home'?'/':page==='admin-support'?'/admin/support':`/${page}`;}
export function resolvePage(url:Pick<URL,'pathname'|'search'|'hash'>):Page {
 const legacy=url.hash.slice(1);if(isPage(legacy))return legacy;
 const view=new URLSearchParams(url.search).get('view');if(view==='support'||view==='admin-support')return view;
 const path=url.pathname.replace(/\/+$/,'')||'/';if(path==='/admin/support')return 'admin-support';
 const candidate=path.slice(1);return isPage(candidate)?candidate:'home';
}
export function canonicalUrl(url:Pick<URL,'pathname'|'search'|'hash'>):string {
 const query=new URLSearchParams(url.search);if(['support','admin-support'].includes(query.get('view')||''))query.delete('view');
 const q=query.toString();const hash=isPage(url.hash.slice(1))?'':url.hash;
 return pagePath(resolvePage(url))+(q?'?'+q:'')+hash;
}
