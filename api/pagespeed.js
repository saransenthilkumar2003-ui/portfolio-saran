import {database} from '../lib/audit-store.js';
import {parsePublicUrl} from '../lib/public-fetch.js';
import {validSpeedRequest,claimSpeedTest,pageSpeedKey,runPageSpeed} from '../lib/pagespeed.js';
export const config={maxDuration:60};
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'POST required'});
 if(!String(req.headers['content-type']||'').includes('application/json'))return res.status(415).json({error:'JSON required'});
 let body=req.body;
 try{if(typeof body==='string'){if(body.length>3000)return res.status(413).json({error:'Request too large'});body=JSON.parse(body)}}catch{return res.status(400).json({error:'Invalid JSON'})}
 if(!validSpeedRequest(body))return res.status(400).json({error:'A completed audit, page URL and device are required.'});
 let url;try{url=parsePublicUrl(body.url)}catch(e){return res.status(400).json({error:e.message})}
 try{
  const db=database(),key=await pageSpeedKey(db);
  await claimSpeedTest(db,body,url.hostname);
  return res.status(200).json(await runPageSpeed(url.href,body.device,key));
 }catch(e){return res.status(e.status||503).json({error:e.status?e.message:'Speed tests are not available right now.'})}
}
