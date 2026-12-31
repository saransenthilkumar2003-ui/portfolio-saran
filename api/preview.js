// Picture of the audited website for the scanning screen, taken by Google PageSpeed.
// Works for websites that block embedding. Public DNS is verified before Google is asked.
import {database} from '../lib/audit-store.js';
import {pageSpeedKey,pageScreenshot} from '../lib/pagespeed.js';
import {parsePublicUrl,resolvePublic} from '../lib/public-fetch.js';
export const config={maxDuration:60};
let active=0;
const quotas=new Map(),pictures=new Map(),KEEP=600000;
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'POST required'});
 if(!String(req.headers['content-type']||'').includes('application/json'))return res.status(415).json({error:'JSON required'});
 let body=req.body;
 try{if(typeof body==='string'){if(body.length>2000)return res.status(413).json({error:'Request too large'});body=JSON.parse(body)}}catch{return res.status(400).json({error:'Invalid JSON'})}
 let url;
 try{if(body?.permission!==true)throw Error('Permission required');url=parsePublicUrl(body.url)}catch{return res.status(400).json({error:'Public website URL and permission required'})}
 const now=Date.now(),ip=String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown').slice(0,100);
 for(const [key,value] of quotas)if(value.until<=now)quotas.delete(key);
 const q=quotas.get(ip)||{n:0,until:now+60000};
 if(active>=4||q.n>=4||quotas.size>=1000&&!quotas.has(ip))return res.status(429).json({error:'Preview capacity reached'});
 q.n++;quotas.set(ip,q);active++;
 try{
  for(const [key,value] of pictures)if(value.until<=now)pictures.delete(key);
  let image=pictures.get(url.href)?.image;
  if(!image){
   await resolvePublic(url.hostname);
   image=await pageScreenshot(url.href,await pageSpeedKey(database()));
   if(pictures.size>=30)pictures.delete(pictures.keys().next().value);
   pictures.set(url.href,{image,until:Date.now()+KEEP});
  }
  return res.status(200).json({url:url.href,image});
 }
 catch(e){return res.status(e.status||400).json({error:'Website preview unavailable'})}
 finally{active--}
}
