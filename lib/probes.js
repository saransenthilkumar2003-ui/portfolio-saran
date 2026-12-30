// Small, time-limited requests used by the extra checks: links, page variants, styles and scripts.
import http from 'node:http';
import https from 'node:https';
import zlib from 'node:zlib';
import {parsePublicUrl,resolvePublic} from './public-fetch.js';
const BOT='SEObySaranAudit/1.0 (+https://seobysaran.in/audit/)';
export const MOBILE_UA='Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 '+BOT;
// bytes 0 = headers only.
async function once(url,{timeout,bytes=0,headers={}}){
 const record=await resolvePublic(url.hostname,Math.min(timeout,2500));
 return new Promise((resolve,reject)=>{let timer;
  const req=(url.protocol==='https:'?https:http).request(url,{method:'GET',agent:false,servername:url.hostname,headers:{'User-Agent':BOT,Accept:'text/html,application/xhtml+xml,*/*;q=0.8','Accept-Encoding':'identity',...headers},lookup(_h,o,cb){if(o?.all)cb(null,[record]);else cb(null,record.address,record.family)}},res=>{
   const chunks=[];let got=0,ended=false;const finish=()=>{if(ended)return;ended=true;clearTimeout(timer);resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks),cut:bytes>0&&got>=bytes});res.destroy()};
   if(!bytes)return finish();res.on('data',c=>{chunks.push(c);got+=c.length;if(got>=bytes)finish()});res.on('end',finish);res.on('error',e=>{if(!ended)reject(e)})});
  timer=setTimeout(()=>req.destroy(Error('Timed out')),timeout);req.on('error',e=>{clearTimeout(timer);reject(e)});req.end()});
}
const failure=e=>({status:0,error:/ENOTFOUND|EAI_NODATA/.test(e?.code||'')?'address not found':'no answer'});
// follow:false reports the first answer, so redirects can be seen.
export async function request(input,{follow=true,timeout=5000,...options}={}){
 try{let url=parsePublicUrl(input),hops=0;
  for(;;){const r=await once(url,{timeout,...options}),to=r.status>=300&&r.status<400&&r.headers.location?new URL(r.headers.location,url).href:'';
   if(!to||!follow)return {...r,url:url.href,location:to,hops};if(++hops>4)return {status:0,error:'too many redirects'};url=parsePublicUrl(to)}
 }catch(e){return failure(e)}
}
export function decode(r){try{const e=String(r.headers?.['content-encoding']||'').toLowerCase(),o={finishFlush:zlib.constants.Z_SYNC_FLUSH};return (/br/.test(e)?zlib.brotliDecompressSync(r.body,{finishFlush:zlib.constants.BROTLI_OPERATION_FLUSH}):/gzip/.test(e)?zlib.gunzipSync(r.body,o):/deflate/.test(e)?zlib.inflateSync(r.body,o):r.body).toString('utf8')}catch{return ''}}
export async function each(list,parallel,until,work){let i=0;await Promise.all(Array.from({length:Math.min(parallel,list.length)},async()=>{while(i<list.length){const left=until-Date.now();if(left<400)return;const x=list[i++];await work(x,Math.min(5000,left))}}))}
// A site that refuses bots is "unknown", never "broken".
export const linkVerdict=r=>!r?'unknown':r.status>=200&&r.status<400?'ok':[401,403,405,406,429,451,503,999].includes(r.status)||r.status===0&&r.error!=='address not found'?'unknown':'broken';
export const linkNote=r=>r.status?'HTTP '+r.status:r.error;

// Runs every request for one audit. `ask` is replaceable in tests.
export async function gather({owner,pages,sitemap,known,mayFetch,sameSite,until,ask=request}){
 const out={links:new Map(),mobile:new Map(),assets:new Map(),http:null,www:null},host=owner.hostname,html=pages.filter(p=>p.html);
 const internal=[],external=[],seen=new Set(known);const add=(u,list)=>{if(u&&!seen.has(u)&&/^https?:/.test(u)){seen.add(u);list.push(u)}};
 for(const p of html){if(p.canonicalTarget&&sameSite(p.canonicalTarget))add(p.canonicalTarget,internal)}
 for(const u of (sitemap?.urls||[]).slice(0,20))if(sameSite(u))add(u,internal);
 for(const p of html)for(const l of p.links)add(l.url,l.url&&sameSite(l.url)?internal:external);
 const safe=u=>mayFetch(u)&&!/\b(?:logout|signout|delete|unsubscribe|checkout|cart|wp-admin|add-to-cart)\b/i.test(u);
 const inside=internal.filter(safe).slice(0,70),outside=external.slice(0,50),assets=new Map();
 for(const p of html){p.$('link[rel~=stylesheet][href]').each((_,x)=>{const u=resolve(p.$(x).attr('href'),p.documentBase);if(u&&sameSite(u))assets.set(u,'css')});p.$('script[src]').each((_,x)=>{const u=resolve(p.$(x).attr('src'),p.documentBase);if(u&&sameSite(u)&&!assets.has(u))assets.set(u,'js')})}
 const www=new URL(owner.origin+'/');www.hostname=host.startsWith('www.')?host.slice(4):'www.'+host;
 await Promise.all([
  (async()=>{out.http=await ask('http://'+host+'/',{follow:false})})(),
  (async()=>{out.www=await ask(www.href,{follow:true});out.www.asked=www.hostname})(),
  each(html,3,until,async(p,timeout)=>out.mobile.set(p.url,await ask(p.url,{timeout,bytes:1500000,headers:{'User-Agent':MOBILE_UA,'Accept-Encoding':'gzip, br'}}))),
  each([...assets].filter(([u])=>mayFetch(u)).slice(0,40),3,until,async([u,type],timeout)=>out.assets.set(u,{type,...await ask(u,{timeout,bytes:type==='css'?400000:0,headers:{'Accept-Encoding':'gzip, br'}})})),
  each(inside,4,until,async(u,timeout)=>out.links.set(u,await ask(u,{timeout,follow:false}))),
  each(outside,5,until,async(u,timeout)=>out.links.set(u,await ask(u,{timeout}))),
 ]);
 return out;
}
const resolve=(v,b)=>{try{const u=new URL(v,b);u.hash='';return /^https?:$/.test(u.protocol)?u.href:null}catch{return null}};
