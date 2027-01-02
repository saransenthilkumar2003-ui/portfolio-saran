import {runAudit} from '../lib/engine.js';
import {parsePublicUrl} from '../lib/public-fetch.js';
import {validEmail,validName,saveAudit,database} from '../lib/audit-store.js';
import {pageSpeedKey,runPageSpeed} from '../lib/pagespeed.js';
// Local per-instance guard. Configure distributed rate limiting at the deployment edge too.
let active=0;
const quota=new Map(),WINDOW=60000;
function allow(ip){const now=Date.now();for(const [k,v] of quota)if(v.until<=now)quota.delete(k);const key=String(ip||'unknown').slice(0,120);const entry=quota.get(key)||{count:0,until:now+WINDOW};if(entry.count>=3||quota.size>=2000&&!quota.has(key))return false;entry.count++;quota.set(key,entry);return true}
export const config={maxDuration:60};
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'POST required'});
 if(req.headers['content-type']&&!String(req.headers['content-type']).includes('application/json'))return res.status(415).json({error:'JSON required'});
 let body=req.body;
 try{if(typeof body==='string'){if(body.length>4000)return res.status(413).json({error:'Request too large'});body=JSON.parse(body)}}catch{return res.status(400).json({error:'Invalid JSON'})}
 if(!body||typeof body!=='object'||body.permission!==true||!['audit-v5','audit-v6','audit-v7'].includes(body.noticeVersion))return res.status(400).json({error:'Website permission and current privacy notice agreement are required.'});
 // audit-v7 asks for the email later, at the PDF download. Pages opened before that change still send both details here.
 if(body.noticeVersion!=='audit-v7'&&(!validName(body.name)||!validEmail(body.email)))return res.status(400).json({error:'Valid name and email are required.'});
 let url;try{url=parsePublicUrl(body.url)}catch(e){return res.status(400).json({error:e.message})}
 if(Number(body.limit)!==15)return res.status(400).json({error:'The audit uses a fixed maximum of 15 pages.'});
 const ip=(Array.isArray(req.headers['x-vercel-forwarded-for'])?req.headers['x-vercel-forwarded-for'][0]:req.headers['x-vercel-forwarded-for'])?.split(',')[0]?.trim()||req.socket?.remoteAddress;
 if(active>=2||!allow(ip)){res.setHeader('Retry-After','60');return res.status(429).json({error:'Audit capacity reached. Try again shortly.'})}
 active++;
 try{
  // Google tests the first page while the crawl runs. If it is slow or unavailable, the audit continues without it.
  const lighthouse=(async()=>{const key=await pageSpeedKey(database());return runPageSpeed(url.href,'mobile',key,{timeout:50000})})().catch(()=>null);
  const report=await runAudit(url.href,{limit:Number(body.limit),lighthouse});
  let saved={saved:false,leadSaved:false};try{saved=await saveAudit(report,{name:body.name,email:body.email,newsletterOptIn:body.newsletterOptIn===true,noticeVersion:body.noticeVersion})}catch{ /* audit is still available even if storage is unavailable */ }
  return res.status(200).json({...report,...saved});
 }catch(e){return res.status(500).json({error:'Audit could not finish. Try again later or contact Saran.'})}finally{active--}
}
