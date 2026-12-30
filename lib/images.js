// Requests the images used by the audited pages and reads status, file size, format and pixel size.
// Same rules as the AI visibility tool: over 100 KB is large, and 401, 403, 429 and 999 mean the
// host blocks bots, so those images are left out instead of being called broken.
import http from 'node:http';
import https from 'node:https';
import {parsePublicUrl,resolvePublic} from './public-fetch.js';
const UA='SEObySaranAudit/1.0 (+https://seobysaran.in/audit/)',SAMPLE=65536;
export const LARGE=102400,MAX_IMAGES=120;
const BLOCKED=new Set([401,403,429,999]);

// Format and pixel size from the first bytes of the file.
export function imageInfo(b){
 const s=(a,n)=>b.toString('latin1',a,a+n);
 if(b.length>=24&&b.readUInt32BE(0)===0x89504e47)return {format:'PNG',width:b.readUInt32BE(16),height:b.readUInt32BE(20)};
 if(b.length>=10&&s(0,3)==='GIF')return {format:'GIF',width:b.readUInt16LE(6),height:b.readUInt16LE(8)};
 if(b.length>=30&&s(0,4)==='RIFF'&&s(8,4)==='WEBP'){const k=s(12,4);
  if(k==='VP8X')return {format:'WebP',width:1+b.readUIntLE(24,3),height:1+b.readUIntLE(27,3)};
  if(k==='VP8L'){const n=b.readUInt32LE(21);return {format:'WebP',width:1+(n&0x3fff),height:1+((n>>>14)&0x3fff)}}
  if(k==='VP8 ')return {format:'WebP',width:b.readUInt16LE(26)&0x3fff,height:b.readUInt16LE(28)&0x3fff};return {format:'WebP'}}
 if(b.length>=4&&b[0]===0xff&&b[1]===0xd8){let i=2;while(i+9<b.length){if(b[i]!==0xff){i++;continue}const m=b[i+1];if(m===0xff){i++;continue}if(m>=0xd0&&m<=0xd9||m===1){i+=2;continue}
   if(m>=0xc0&&m<=0xcf&&![0xc4,0xc8,0xcc].includes(m))return {format:'JPEG',height:b.readUInt16BE(i+5),width:b.readUInt16BE(i+7)};i+=2+b.readUInt16BE(i+2)}return {format:'JPEG'}}
 if(b.length>=12&&s(4,4)==='ftyp'&&/avi[fs]/.test(s(8,24))){const i=b.indexOf('ispe');return i>0&&i+16<=b.length?{format:'AVIF',width:b.readUInt32BE(i+8),height:b.readUInt32BE(i+12)}:{format:'AVIF'}}
 if(/^\s*(?:<\?xml|<!--|<!doctype svg|<svg)/i.test(b.toString('utf8',0,300)))return {format:'SVG'};
 return {};
}
async function requestOnce(url,timeout){
 const record=await resolvePublic(url.hostname,Math.min(timeout,2500));
 return new Promise((resolve,reject)=>{
  let timer;const client=url.protocol==='https:'?https:http;
  const req=client.request(url,{method:'GET',agent:false,servername:url.hostname,headers:{'User-Agent':UA,Accept:'image/avif,image/webp,image/*,*/*;q=0.5','Accept-Encoding':'identity',Range:'bytes=0-'+(SAMPLE-1)},lookup(_h,o,cb){if(o?.all)cb(null,[record]);else cb(null,record.address,record.family)}},res=>{
   const chunks=[];let got=0,ended=false;
   const finish=()=>{if(ended)return;ended=true;clearTimeout(timer);const total=/\/(\d+)\s*$/.exec(res.headers['content-range']||'')?.[1];
    resolve({status:res.statusCode===206||res.statusCode===416?200:res.statusCode,location:res.headers.location,cache:res.headers['cache-control']||'',type:String(res.headers['content-type']||'').toLowerCase(),size:Number(total||(res.statusCode===206?0:res.headers['content-length'])||(res.complete?got:0))||0,head:Buffer.concat(chunks)});res.destroy()};
   res.on('data',c=>{chunks.push(c);got+=c.length;if(got>=SAMPLE)finish()});res.on('end',finish);res.on('error',e=>{if(!ended)reject(e)});
  });
  timer=setTimeout(()=>req.destroy(Error('Timed out')),timeout);req.on('error',e=>{clearTimeout(timer);reject(e)});req.end();
 });
}
export async function probeImage(input,timeout=5000){
 try{let url=parsePublicUrl(input);
  for(let hop=0;hop<4;hop++){const r=await requestOnce(url,timeout);
   if(r.status>=300&&r.status<400&&r.location){url=parsePublicUrl(new URL(r.location,url).href);continue}
   const info=r.status===200?imageInfo(r.head):{};
   return {status:r.status,size:r.size,cache:r.cache,...info,page:r.status===200&&!info.format&&/text\/html/.test(r.type)}}
  return {status:0,error:'Too many redirects'};
 }catch(e){return {status:0,error:/ENOTFOUND|EAI_NODATA/.test(e?.code||'')?'Address not found':'No answer'}}
}
// Checks many images at once within a time limit. Images not reached stay "not checked".
export async function probeImages(urls,{probe=probeImage,until=Date.now()+10000,parallel=10}={}){
 const list=[...new Set(urls)].slice(0,MAX_IMAGES),out=new Map();let i=0;
 await Promise.all(Array.from({length:Math.min(parallel,list.length)},async()=>{while(i<list.length){const left=until-Date.now();if(left<400)return;const u=list[i++];out.set(u,await probe(u,Math.min(5000,left)))}}));
 return out;
}
export const isBlocked=r=>BLOCKED.has(r.status)||r.status===0&&r.error!=='Address not found';
export const isBroken=r=>!isBlocked(r)&&(r.status>=400||r.status===0||r.page===true);
// Bytes that could be saved, using Lighthouse's guide sizes per pixel. PNG and GIF are covered by the format check.
export function compressionSaving(r){const perPixel={JPEG:2/8,WebP:2/12,AVIF:2/12}[r.format];if(!perPixel||!r.size||!r.width||!r.height)return 0;const saving=r.size-r.width*r.height*perPixel;return saving>=12288?Math.round(saving):0}
export const kb=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.round(n/1024)+' KB';
